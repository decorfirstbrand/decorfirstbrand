import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { normalizePhoneNumber } from '@/lib/phoneUtils';
import { buildTrackingLink } from '@/lib/tracking';
import { normalizeOrderStatus } from '@/lib/orderStatus';
import { getOrderTrackingFields } from '@/lib/orderTracking';

export async function GET() {
  try {
    // Ensure database connection
    await prisma.$connect();

    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch user orders
    const userOrders = await prisma.order.findMany({
      where: {
        userId: session.user.id,
        OR: [
          { paymentStatus: 'completed' },
          { status: 'confirmed' },
          {  OR: [
            { paymentStatus: 'pending' },
            { paymentStatus: 'failed' }
          ], createdAt: { gte: new Date(Date.now() - 48 * 60 * 60 * 1000) } }
        ]
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: true,
                price: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    }).catch(error => {
      console.error('Database query failed:', error);
      throw new Error('Failed to fetch orders from database');
    });

    // Fetch user details to get phone number
    const user = await prisma.user.findUnique({
      where: {
        id: session.user.id
      },
      select: {
        phoneNumber: true
      }
    });

    let guestOrders = [];
    if (user?.phoneNumber) {
      // Normalize user's phone number
      const normalizedUserPhone = normalizePhoneNumber(user.phoneNumber);
      
      if (normalizedUserPhone) {
        // Find guest orders where guestInfo contains the phone number
        const allGuestOrders = await prisma.order.findMany({
          where: {
            guestInfo: {
              not: null
            }
          },
          include: {
            items: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    images: true,
                    price: true
                  }
                }
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        });

        // Filter guest orders by normalized phone number
        guestOrders = allGuestOrders.filter(order => {
          if (order.guestInfo && typeof order.guestInfo === 'object' && 'phone' in order.guestInfo) {
            const guestPhone = (order.guestInfo as { phone: string }).phone;
            const normalizedGuestPhone = normalizePhoneNumber(guestPhone);
            return normalizedGuestPhone === normalizedUserPhone;
          }
          return false;
        });
      }
    }

    // Combine user orders and guest orders
    const allOrders = [...userOrders, ...guestOrders];

    // Sort all orders by date (newest first)
    allOrders.sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const formattedOrders = allOrders.filter(order => order.items.length > 0).map(order => {
      const { trackingProvider, trackingId, customShippingService } = getOrderTrackingFields(order);

      return ({
      id: order.id,
      date: order.createdAt.toISOString(),
      status: normalizeOrderStatus(order.status),
      paymentStatus: order.paymentStatus,
      paymentMode: order.paymentMode || '',
      paymentMethod: order.paymentMethod || '',
      trackingProvider,
      trackingId,
      customShippingService,
      trackingUrl: buildTrackingLink(trackingProvider, trackingId),
      total: order.total,
      items: order.items.map(item => ({
        id: item.id,
        name: item.product.name,
        image: item.product.images[0],
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity
      }))
    })});

    return NextResponse.json(formattedOrders);
  } catch (error: any) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch orders' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}