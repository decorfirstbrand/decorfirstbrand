import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { ORDER_STATUSES, normalizeOrderStatus } from '@/lib/orderStatus';
import { getOrderTrackingFields } from '@/lib/orderTracking';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { orderId } = await context.params;

    if (!session?.user?.role || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { status } = await request.json();

    if (!status || !orderId) {
      return NextResponse.json(
        { error: !status ? 'Status is required' : 'Order ID is required' },
        { status: 400 }
      );
    }

    if (!ORDER_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
    }

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
      select: { transactionDetails: true },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const transactionDetails =
      existingOrder.transactionDetails && typeof existingOrder.transactionDetails === 'object'
        ? { ...(existingOrder.transactionDetails as Record<string, unknown>) }
        : {};

    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        transactionDetails: transactionDetails as Prisma.InputJsonValue,
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            phoneNumber: true,
          },
        },
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    const tracking = getOrderTrackingFields({
      ...order,
      transactionDetails: order.transactionDetails,
    });

    return NextResponse.json({
      ...order,
      status: normalizeOrderStatus(order.status),
      ...tracking,
    });
  } catch (error: unknown) {
    console.error('Error updating order status:', error);
    const prismaError = error as { code?: string };
    if (prismaError.code === 'P2025') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
