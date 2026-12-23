import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { normalizeTrackingProvider } from '@/lib/tracking';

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

    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }

    const { trackingProvider, trackingId, customShippingService } = await request.json();

    const normalizedProvider = normalizeTrackingProvider(trackingProvider);
    const normalizedTrackingId = typeof trackingId === 'string' ? trackingId.trim() : '';
    const normalizedCustomService =
      typeof customShippingService === 'string' ? customShippingService.trim() : '';

    if (normalizedTrackingId && !normalizedProvider) {
      return NextResponse.json(
        { error: 'Valid shipping service is required when tracking ID is set' },
        { status: 400 }
      );
    }

    if (normalizedProvider === 'OTHERS' && normalizedTrackingId && !normalizedCustomService) {
      return NextResponse.json(
        { error: 'Shipping service name is required for Others' },
        { status: 400 }
      );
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

    transactionDetails.trackingProvider = normalizedProvider;
    transactionDetails.trackingId = normalizedTrackingId || null;
    transactionDetails.customShippingService =
      normalizedProvider === 'OTHERS' ? normalizedCustomService || null : null;

    await prisma.order.update({
      where: { id: orderId },
      data: {
        transactionDetails: transactionDetails as Prisma.InputJsonValue,
      },
    });

    const responsePayload = {
      trackingProvider: normalizedProvider,
      trackingId: normalizedTrackingId || null,
      customShippingService:
        normalizedProvider === 'OTHERS' ? normalizedCustomService || null : null,
    };

    return NextResponse.json(responsePayload);
  } catch (error: unknown) {
    console.error('Error updating order tracking details:', error);
    const prismaError = error as { code?: string };
    if (prismaError.code === 'P2025') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
