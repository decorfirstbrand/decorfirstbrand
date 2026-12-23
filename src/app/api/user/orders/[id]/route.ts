import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { buildTrackingLink } from '@/lib/tracking';
import { normalizeOrderStatus } from '@/lib/orderStatus';
import { getOrderTrackingFields } from '@/lib/orderTracking';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;
    
    // Check if user is authenticated
    let order;
    if (session?.user) {
      // Authenticated user - check their order first
      order = await prisma.order.findUnique({
        where: {
          id,
          userId: session.user.id
        },
        include: {
          items: {
            include: {
              product: true
            }
          },
          user: {
            select: {
              name: true,
              email: true,
              phoneNumber: true
            }
          }
        }
      });
      
      // If not found and user has phone number, check for guest orders with same phone
      if (!order) {
        const user = await prisma.user.findUnique({
          where: {
            id: session.user.id
          },
          select: {
            phoneNumber: true
          }
        });
        
        if (user?.phoneNumber) {
          // Find the order by ID first
          const potentialOrder = await prisma.order.findUnique({
            where: {
              id
            },
            include: {
              items: {
                include: {
                  product: true
                }
              }
            }
          });
          
          // If it's a guest order and phone numbers match, allow access
          if (potentialOrder && potentialOrder.guestInfo) {
            const { normalizePhoneNumber } = await import('@/lib/phoneUtils');
            const userPhone = normalizePhoneNumber(user.phoneNumber);
            const guestPhone = normalizePhoneNumber((potentialOrder.guestInfo as { phone: string }).phone);
            
            if (userPhone === guestPhone) {
              order = potentialOrder;
              order.user = {
                name: order.guestInfo.name,
                email: order.guestInfo.email || '',
                phoneNumber: order.guestInfo.phone
              };
            }
          }
        }
      }
    } else {
      // Guest user - allow access to guest orders
      order = await prisma.order.findUnique({
        where: {
          id
        },
        include: {
          items: {
            include: {
              product: true
            }
          }
        }
      });
      
      // If it's a guest order, add guest info to the response
      if (order && order.guestInfo) {
        order.user = {
          name: order.guestInfo.name,
          email: order.guestInfo.email || '',
          phoneNumber: order.guestInfo.phone
        };
      }
    }

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const { trackingProvider, trackingId, customShippingService } = getOrderTrackingFields(order);

    const formattedOrder = {
      id: order.id,
      date: order.createdAt.toISOString(),
      status: normalizeOrderStatus(order.status),
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      transactionId: order.transactionId,
      trackingProvider,
      trackingId,
      customShippingService,
      trackingUrl: buildTrackingLink(trackingProvider, trackingId),
      total: order.total,
      shippingAddress: order.shippingAddress,
      customerInfo: {
        name: order.user?.name || (order.guestInfo?.name || ''),
        email: order.user?.email || (order.guestInfo?.email || ''),
        phone: order.user?.phoneNumber || (order.guestInfo?.phone || '')
      },
      items: order.items.map(item => ({
        id: item.product.id,
        name: item.product.name,
        image: item.product.images[0],
        price: item.price,
        quantity: item.quantity,
        size: item.size
      }))
    };

    return NextResponse.json(formattedOrder);
  } catch (error) {
    console.error('Error fetching order details:', error);
    return NextResponse.json(
      { error: 'Failed to fetch order details' },
      { status: 500 }
    );
  }
}