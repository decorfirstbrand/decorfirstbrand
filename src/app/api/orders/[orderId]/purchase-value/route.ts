import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// Returns only what the Meta Pixel Purchase event needs for an order.
// Used by the order confirmation page (works for both logged-in and guest orders).
export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await params;

    if (!/^[a-f0-9]{24}$/i.test(orderId)) {
      return NextResponse.json({ error: 'Invalid order id' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        total: true,
        finalAmount: true,
        items: { select: { productId: true, quantity: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({
      orderId: order.id,
      value: order.finalAmount ?? order.total,
      currency: 'INR',
      contentIds: order.items.map((item) => item.productId),
      numItems: order.items.reduce((sum, item) => sum + item.quantity, 0),
    });
  } catch (error) {
    console.error('Error fetching purchase value:', error);
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 });
  }
}
