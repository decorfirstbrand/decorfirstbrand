import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  request: Request,
  context: { params: { id: string } }
) {
  try {
    const productId = context.params.id;

    if (!productId) {
      return NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
    }

    // Extract actual ID from slug if it contains a slug
    // Format could be "product-name-fullid" or just "fullid"
    // MongoDB ObjectIds are 24 characters long
    const actualId = productId.includes('-') && productId.length >= 24 
      ? productId.slice(-24) // Get the last 24 characters which should be the ObjectId
      : productId;

    // Validate that we have a valid ObjectId format
    if (!/^[0-9a-fA-F]{24}$/.test(actualId)) {
      return NextResponse.json(
        { error: 'Invalid product ID format' },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: actualId },
      include: {
        category: true,
        subCategory: true,
        sizes: true,
        reviews: {
          include: {
            user: {
              select: { name: true, id: true }
            }
          }
        }
      }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    const realReviewCount = product.reviews.length;
    const realReviewSum = product.reviews.reduce((sum, review) => sum + review.rating, 0);
    const realAverage = realReviewCount > 0 ? realReviewSum / realReviewCount : 0;
    const adminCount = Math.max(0, product.ratingCount ?? 0);
    const adminStar = Math.min(5, Math.max(0, product.ratingStar ?? 0));
    const combinedReviewCount = adminCount + realReviewCount;
    const combinedRating =
      combinedReviewCount > 0
        ? ((adminStar * adminCount) + realReviewSum) / combinedReviewCount
        : 0;

    const productWithRating = {
      ...product,
      rating: combinedReviewCount > 0 ? combinedRating : realAverage,
      reviewCount: combinedReviewCount,
      adminRatingCount: adminCount,
      adminRatingStar: adminStar
    };

    return NextResponse.json({ product: productWithRating });
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    );
  }
}