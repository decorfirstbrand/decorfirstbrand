import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { normalizePhoneNumber } from '@/lib/phoneUtils';
import { buildTrackingLink } from '@/lib/tracking';
import { normalizeOrderStatus } from '@/lib/orderStatus';
import { getOrderTrackingFields } from '@/lib/orderTracking';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get('phone');

    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    // Normalize the provided phone number
    const normalizedPhone = normalizePhoneNumber(phone);
    if (!normalizedPhone) {
      return NextResponse.json({ error: 'Invalid phone number format' }, { status: 400 });
    }

    // Find orders where guestInfo contains the phone number
    // Since guestInfo is a Json field, we need to use raw query for MongoDB
    const orders = await prisma.order.findMany({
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

    // Filter orders by normalized phone number
    const filteredOrders = orders.filter(order => {
      if (order.guestInfo && typeof order.guestInfo === 'object' && 'phone' in order.guestInfo) {
        const guestPhone = (order.guestInfo as { phone: string }).phone;
        const normalizedGuestPhone = normalizePhoneNumber(guestPhone);
        return normalizedGuestPhone === normalizedPhone;
      }
      return false;
    });

    const formattedOrders = filteredOrders.map(order => {
      const { trackingProvider, trackingId, customShippingService } = getOrderTrackingFields(order);

      return ({
      id: order.id,
      date: order.createdAt.toISOString(),
      status: normalizeOrderStatus(order.status),
      paymentStatus: order.paymentStatus,
      paymentMode: order.paymentMode || '',
      paymentMethod: order.paymentMethod,
      trackingProvider,
      trackingId,
      customShippingService,
      trackingUrl: buildTrackingLink(trackingProvider, trackingId),
      total: order.total,
      items: order.items.map(item => ({
        id: item.product.id,
        name: item.product.name,
        image: item.product.images[0],
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity
      }))
    })});

    return NextResponse.json(formattedOrders);
  } catch (error: any) {
    console.error('Error fetching guest orders:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch guest orders' },
      { status: 500 }
    );
  }
}