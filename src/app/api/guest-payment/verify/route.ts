import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      dbOrderId,
      guestInfo
    } = await req.json();

    // Verify the payment signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(body.toString())
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (!isAuthentic) {
      await prisma.order.update({
        where: { id: dbOrderId },
        data: {
          status: 'failed',
          paymentStatus: 'failed'
        }
      });

      return NextResponse.json(
        { error: 'Payment verification failed' },
        { status: 400 }
      );
    }

    // Get the order details to check for coupon usage
    const existingOrder = await prisma.order.findUnique({
      where: { id: dbOrderId },
      include: {
        items: {
          include: {
            product: true
          }
        }
      }
    });

    if (!existingOrder) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    const existingTransactionDetails =
      existingOrder.transactionDetails &&
      typeof existingOrder.transactionDetails === 'object' &&
      !Array.isArray(existingOrder.transactionDetails)
        ? (existingOrder.transactionDetails as Record<string, any>)
        : {};

    // Update order status, reduce product stock, clear cart, record coupon usage, and create notification in a transaction
    const order = await prisma.$transaction(async (tx) => {
      // Update order status
      const updatedOrder = await tx.order.update({
        where: { id: dbOrderId },
        data: {
          status: 'confirmed',
          paymentStatus: 'completed',
          paymentId: razorpay_payment_id,
          paymentMode: 'razorpay',
          paymentTimestamp: new Date(),
          transactionDetails: {
            ...existingTransactionDetails,
            razorpay_payment_id,
            razorpay_order_id,
            razorpay_signature
          }
        }
      });
      
      // Record coupon usage if a coupon was used
      if (existingOrder.couponCode) {
        console.log(`Recording usage for coupon: ${existingOrder.couponCode}`);
        // For guest orders, we don't associate coupon usage with a user
        // But we still increment the global usage count
        const coupon = await tx.coupon.findUnique({
          where: { code: existingOrder.couponCode }
        });
        
        if (coupon) {
          // Update coupon usage count
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } }
          });
        }
      }

      // Update product stock and size stock for each item
      for (const item of existingOrder.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          include: { sizes: true }
        });

        if (!product) {
          throw new Error(`Product not found: ${item.productId}`);
        }

        // If the item has a size, update the specific size's stock
        if (item.size) {
          const productSize = product.sizes.find(size => size.size === item.size);
          if (!productSize || productSize.stock < item.quantity) {
            throw new Error(`Insufficient stock for product ${item.productId} size ${item.size}`);
          }

          await tx.productSize.update({
            where: { id: productSize.id },
            data: {
              stock: { decrement: item.quantity }
            }
          });
        } else {
          // If no size specified, update the main product stock
          if (product.stock < item.quantity) {
            throw new Error(`Insufficient stock for product ${item.productId}`);
          }

          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { decrement: item.quantity }
            }
          });
        }
      }

      // Create notification for admin about the new order
      await tx.adminNotification.create({
        data: {
          type: 'order',
          title: 'New Guest Order Placed',
          message: `Guest order #${updatedOrder.id} has been placed and payment confirmed.`,
          isRead: false
        }
      });

      return { updatedOrder, guestDetails: guestInfo };
    });

    // Send order confirmation email
    try {
      const { sendOrderConfirmationEmail } = await import('@/lib/email');
      await sendOrderConfirmationEmail({
        orderNumber: order.updatedOrder.id,
        customerName: order.guestDetails.name || 'Valued Customer',
        customerEmail: order.guestDetails.email || 'guest@example.com', // Use default email if not provided
        productName: existingOrder.items[0]?.product?.name || 'Product', // Use first product name or default
        items: existingOrder.items.map(item => ({
          name: item.product.name,
          quantity: item.quantity,
          price: item.price,
          size: item.size
        })),
        total: existingOrder.total,
        shippingAddress: existingOrder.shippingAddress as any, // Type assertion to avoid JSON type issues
        paymentMode: 'Razorpay'
      });
    } catch (error) {
      console.error('Failed to send order confirmation email:', error);
      // Continue with the order process even if email fails
    }

    // Return order details needed for success modal
    // Record purchase analytics event (server-side) for guest
    try {
      await prisma.analyticsEvent.create({
        data: {
          type: 'purchase',
          orderId: order.updatedOrder.id,
          userType: 'guest',
          metadata: {
            total: existingOrder.total,
            itemCount: existingOrder.items.length,
            paymentId: razorpay_payment_id,
            paymentMode: 'razorpay',
            guestInfo,
          },
        },
      });
    } catch (e) {
      console.error('Failed to record guest purchase analytics:', e);
    }

    return NextResponse.json({
      message: 'Payment verified successfully',
      order: {
        updatedOrder: {
          id: order.updatedOrder.id,
          total: existingOrder.total,
          items: existingOrder.items.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price
          }))
        }
      }
    });
  } catch (error: any) {
    console.error('Error verifying payment:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to verify payment' },
      { status: 500 }
    );
  }
}