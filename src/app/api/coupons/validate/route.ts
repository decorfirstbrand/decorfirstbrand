import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { code, cartTotal, paymentMethod } = await request.json();

    if (!code) {
      return NextResponse.json({ error: 'Coupon code is required' }, { status: 400 });
    }

    if (!cartTotal || cartTotal <= 0) {
      return NextResponse.json({ error: 'Invalid cart total' }, { status: 400 });
    }

    const now = new Date();
    console.log(`Validating coupon: ${code}, cart total: ${cartTotal}`);
    
    const coupon = await prisma.coupon.findFirst({
      where: {
        code: code,
        isActive: true,
        startDate: {
          lte: now
        },
        endDate: {
          gte: now
        }
      }
    });
    
    console.log(`Coupon found:`, coupon ? `${coupon.code} (${coupon.discountType})` : 'Not found');

    if (!coupon) {
      return NextResponse.json({ error: 'Invalid coupon code' }, { status: 400 });
    }
    
    // Check coupon usage limit
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return NextResponse.json(
        { error: 'This coupon has reached its maximum usage limit' },
        { status: 400 }
      );
    }

    if (coupon.minPurchase && cartTotal < coupon.minPurchase) {
      return NextResponse.json(
        { error: `Minimum purchase amount of ₹${coupon.minPurchase} required` },
        { status: 400 }
      );
    }

    // Check payment method restrictions
    if (paymentMethod === 'cod' && !coupon.codEnabled) {
      return NextResponse.json(
        { error: 'This coupon is only valid for Prepaid payment methods' },
        { status: 400 }
      );
    }

    if (paymentMethod && paymentMethod !== 'cod' && !coupon.prepaidEnabled) {
      return NextResponse.json(
        { error: 'This coupon is only valid for Cash on Delivery' },
        { status: 400 }
      );
    }

    let discount = 0;
    if (coupon.discountType === 'percentage') {
      discount = (cartTotal * coupon.discountAmount) / 100;
      if (coupon.maxDiscount) {
        discount = Math.min(discount, coupon.maxDiscount);
      }
    } else {
      discount = coupon.discountAmount;
    }

    return NextResponse.json({
      success: true,
      discount: Math.round(discount),
      couponDetails: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountAmount: coupon.discountAmount,
        maxDiscount: coupon.maxDiscount,
        codEnabled: coupon.codEnabled,
        prepaidEnabled: coupon.prepaidEnabled
      }
    });
  } catch (error) {
    console.error('Error validating coupon:', error);
    return NextResponse.json(
      { error: 'Failed to validate coupon' },
      { status: 500 }
    );
  }
}