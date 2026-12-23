import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/coupons/active - public list of coupons visible on the checkout page
export async function GET() {
  try {
    const now = new Date();

    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        visibleOnCheckout: true,
        startDate: { lte: now },
        endDate: { gte: now }
      },
      orderBy: { createdAt: 'desc' }
    });

    const availableCoupons = coupons
      .filter((coupon) => !coupon.usageLimit || coupon.usedCount < coupon.usageLimit)
      .map((coupon) => ({
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountAmount: coupon.discountAmount,
        maxDiscount: coupon.maxDiscount,
        minPurchase: coupon.minPurchase,
        codEnabled: coupon.codEnabled,
        prepaidEnabled: coupon.prepaidEnabled
      }));

    return NextResponse.json({ coupons: availableCoupons });
  } catch (error) {
    console.error('Error fetching active coupons:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
