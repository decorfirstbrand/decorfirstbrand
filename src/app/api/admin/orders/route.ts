import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { normalizeOrderStatus } from '@/lib/orderStatus';
import { getOrderTrackingFields } from '@/lib/orderTracking';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { role: true },
    });

    if (!user?.role || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orders = await prisma.order.findMany({
      select: {
        id: true,
        createdAt: true,
        status: true,
        paymentStatus: true,
        paymentMode: true,
        paymentMethod: true,
        transactionDetails: true,
        total: true,
        shippingAddress: true,
        guestInfo: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                nickname: true,
                images: true,
                price: true,
                sizes: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(
      orders.map((order) => {
        const tracking = getOrderTrackingFields(order);
        return {
          ...order,
          status: normalizeOrderStatus(order.status),
          ...tracking,
        };
      })
    );
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.role || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderIds } = await request.json();
    const isValidIdList =
      Array.isArray(orderIds) &&
      orderIds.length > 0 &&
      orderIds.every((id) => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id));

    if (!isValidIdList) {
      return NextResponse.json({ error: 'Valid order IDs are required' }, { status: 400 });
    }

    const where = { orderId: { in: orderIds as string[] } };
    const [, , deletedOrders] = await prisma.$transaction([
      prisma.couponUsage.deleteMany({ where }),
      prisma.orderItem.deleteMany({ where }),
      prisma.order.deleteMany({ where: { id: { in: orderIds as string[] } } }),
    ]);

    return NextResponse.json({ deletedCount: deletedOrders.count });
  } catch (error) {
    console.error('Error deleting orders:', error);
    return NextResponse.json({ error: 'Failed to delete orders' }, { status: 500 });
  }
}
