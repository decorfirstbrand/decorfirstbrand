import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import Razorpay from 'razorpay';
import { isFullCodAllowed } from '@/lib/fullCod';
import { generateNextOrderNumber } from '@/lib/orderNumber';

// Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

// Function to validate if the productId is a valid MongoDB ObjectId (24 hex characters)
const isValidObjectId = (id: string) => /^[a-fA-F0-9]{24}$/.test(id);

// Function to clean productId (removes non-hexadecimal characters)
const cleanProductId = (productId: string) => productId.replace(/[^a-fA-F0-9]/g, '');

// Main POST request handler for creating the order
export async function POST(req: Request) {
  try {
    const { guestInfo, items, shippingAddress, couponDiscount = 0, couponCode, onlinePaymentDiscount = 0, paymentMethod = 'online_full', codCharges: clientCodCharges = 0 } = await req.json();
    
    console.log('Guest order request:', { 
      guestInfo: !!guestInfo, 
      itemsCount: items?.length, 
      couponDiscount, 
      couponCode,
      onlinePaymentDiscount,
      paymentMethod
    });

    // Check if required information is present
    if (!guestInfo || !items?.length || !shippingAddress) {
      return NextResponse.json(
        { error: 'Missing required order information' },
        { status: 400 }
      );
    }

    // Validate guest info
    if (!guestInfo.name || !guestInfo.phone) {
      return NextResponse.json(
        { error: 'Guest information is incomplete' },
        { status: 400 }
      );
    }

    // Validate phone number format
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(guestInfo.phone)) {
      return NextResponse.json(
        { error: 'Invalid phone number format' },
        { status: 400 }
      );
    }

    // Validate cart items and check product existence
    for (const item of items) {
      if (!item.productId || !item.quantity || !item.price) {
        return NextResponse.json(
          { error: 'Invalid cart item: missing required fields' },
          { status: 400 }
        );
      }

      // Ensure productId is valid before querying the database
      const cleanedProductId = cleanProductId(item.productId);

      if (!isValidObjectId(cleanedProductId)) {
        return NextResponse.json(
          { error: `Invalid productId format: ${item.productId}` },
          { status: 400 }
        );
      }

      // Verify if the product exists
      const product = await prisma.product.findUnique({
        where: { id: cleanedProductId }
      });

      if (!product) {
        return NextResponse.json(
          { error: `Product not found: ${item.productId}` },
          { status: 400 }
        );
      }

      if (paymentMethod === 'cod' && product.codEligible === false) {
        return NextResponse.json(
          {
            error: 'Some items in your cart are not eligible for Cash on Delivery (COD). Please remove those items or choose a prepaid payment method to proceed.',
            ineligibleProductIds: [product.id]
          },
          { status: 400 }
        );
      }

      if (paymentMethod === 'cod' && item.size?.includes('Single')) {
        return NextResponse.json(
          { error: 'Items with Single size are not eligible for Cash on Delivery (COD).' },
          { status: 400 }
        );
      }
    }

    // Calculate the total amount for the order
    const total = items.reduce(
      (sum: number, item: any) => sum + item.price * item.quantity,
      0
    );

    // Apply coupon discount & online payment discount
    const discount = couponDiscount || 0;
    const onlineDiscount = onlinePaymentDiscount || 0;
    const codCharges = paymentMethod === 'cod' ? (total > 1200 ? 150 : 100) : 0;
    const finalAmount = total - discount - onlineDiscount + codCharges;
    const amountToChargeInPartialCod = finalAmount > 1000 ? 200 : 100;

    const isFullCod = isFullCodAllowed(total, discount);
    
    // For COD, calculate 25% of the total (as per previous request)
    // const amountToCharge = paymentMethod === 'cod' ? finalAmount * 0.25 : finalAmount;
    let amountToCharge = finalAmount;
    if (isFullCod && paymentMethod === 'cod') {
      // For full COD, charge 0
      console.log(`Full COD order: amountToCharge = 0`);
      amountToCharge = 0;
    } else if (paymentMethod === 'cod') {
      // For partial COD, charge a fixed amount
      console.log(`Partial COD order: amountToCharge = ${amountToChargeInPartialCod}`);
      amountToCharge = amountToChargeInPartialCod;
    } 
    
    console.log(`Guest order calculation: total=${total}, discount=${discount}, finalAmount=${finalAmount}, amountToCharge=${amountToCharge}, couponCode=${couponCode || 'none'}, paymentMethod=${paymentMethod}`);


    if (isFullCod && paymentMethod === 'cod') {
      const orderNumber = await generateNextOrderNumber();
      const order = await prisma.order.create({
        data: {
          guestInfo: {
            name: guestInfo.name,
            phone: guestInfo.phone
          },
          items: {
            create: items.map((item: any) => ({
              productId: cleanProductId(item.productId),
              quantity: item.quantity,
              price: item.price,
              size: item.size,
              nickname: item.nickname
            }))
          },
          total: finalAmount,
          status: 'pending',
          shippingAddress,
          paymentId: `COD_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          paymentStatus: 'completed',
          paymentMode: 'cod',
          paymentMethod: 'cod',
          transactionDetails: { orderNumber },
          couponCode: couponCode,
          onlinePaymentDiscount: 0,
          couponDiscount: discount
        }
      });
      
      return NextResponse.json({
        orderId: `COD_${order.id}`,
        amount: 0,
        currency: 'INR',
        dbOrderId: order.id,
        isCOD: true,
        isFullCOD: true,
        total: order.total
      });
    }

    // Validate coupon if provided
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: couponCode }
      });

      if (!coupon) {
        return NextResponse.json({ error: 'Invalid coupon code' }, { status: 400 });
      }

      // Check if the coupon has reached its global usage limit
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        return NextResponse.json({ error: 'This coupon has reached its maximum usage limit' }, { status: 400 });
      }

      const now = new Date();
      if (now < coupon.startDate || now > coupon.endDate) {
        return NextResponse.json({ error: 'Coupon is not valid at this time' }, { status: 400 });
      }
      
      console.log(`Coupon ${couponCode} is valid. Current usage: ${coupon.usedCount}/${coupon.usageLimit || 'unlimited'}`);
    }

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(amountToCharge * 100), // Convert to smallest currency unit (paise)
      currency: 'INR',
      receipt: `guest_order_${Date.now()}`,
    });

    // Create the order in the database
    try {
      const orderNumber = await generateNextOrderNumber();
      const orderData: any = {
        guestInfo: {
          name: guestInfo.name,
          phone: guestInfo.phone
        },
        items: {
          create: items.map((item: any) => ({
            productId: cleanProductId(item.productId), // Clean productId before saving
            quantity: item.quantity,
            price: item.price,
            size: item.size, // Include size information from cart item
            nickname: item.nickname // Include nickname from cart item
          }))
        },
        total: finalAmount,
        status: 'pending',
        shippingAddress,
        paymentId: razorpayOrder.id,
        paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending', // For COD, payment status will be pending until delivery
        paymentMode: 'razorpay',
        paymentMethod: paymentMethod, // Save the payment method
        transactionDetails: {
          orderNumber,
          ...JSON.parse(JSON.stringify(razorpayOrder))
          
        }, // Convert to JSON object
        couponCode: couponCode,
        couponDiscount: couponDiscount || 0,
        onlinePaymentDiscount: onlinePaymentDiscount || 0
      };
      
      const order = await prisma.order.create({
        data: orderData,
        include: {
          items: {
            include: {
              product: true
            }
          }
        }
      });
      
      console.log(`Guest order created with ID: ${order.id}, coupon: ${couponCode || 'none'}, discount: ${couponDiscount || 0}, onlinePaymentDiscount: ${onlinePaymentDiscount || 0}, paymentMethod: ${paymentMethod}`);

      // Respond with the Razorpay order details
      return NextResponse.json({
        orderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        dbOrderId: order.id
      });
    } catch (error: any) {
      if (error.code === 'P2002' && error.meta?.target?.includes('paymentId')) {
        return NextResponse.json(
          { error: 'Order with this payment ID already exists' },
          { status: 409 }
        );
      }
      throw error;
    }

  } catch (error: any) {
    console.error('Error creating guest order:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create order' },
      { status: 500 }
    );
  }
}