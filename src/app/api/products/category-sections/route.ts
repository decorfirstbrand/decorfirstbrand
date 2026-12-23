import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { generateSlug } from '@/utils/slug';

const productSelect = {
  include: {
    category: true,
    subCategory: true,
    sizes: true,
    reviews: {
      select: {
        rating: true,
      },
    },
  },
  orderBy: {
    updatedAt: 'desc',
  },
  take: 20,
  where: {
    status: {
      in: ['active', 'Active'],
    },
    isTop20: true,
  },
};

type ProductWithRelations = {
  reviews: Array<{ rating: number }>;
  sizes?: Array<{ price: number }>;
  ratingStar?: number | null;
  ratingCount?: number | null;
  price: number;
  oldPrice?: number | null;
  [key: string]: unknown;
};

function formatProduct(product: ProductWithRelations) {
  const baseProduct = {
    ...product,
    rating: product.ratingStar ?? (product.reviews.length > 0
      ? product.reviews.reduce((sum: number, review: { rating: number }) => sum + review.rating, 0) / product.reviews.length
      : 0),
    reviewCount: product.ratingCount ?? product.reviews.length,
    reviews: undefined,
  };

  if (product.sizes && product.sizes.length > 0) {
    const prices = product.sizes.map((size: { price: number }) => size.price).filter((price: number) => price > 0);
    if (prices.length > 0) {
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      baseProduct.price = minPrice;
      if (maxPrice > minPrice) {
        baseProduct.oldPrice = maxPrice;
      }
    }
  }

  return baseProduct;
}

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: {
        status: {
          in: ['active', 'Active'],
        },
      },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        description: true,
        products: productSelect,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    const sections = categories
      .map((category) => ({
        id: category.id,
        name: category.name,
        slug: generateSlug(category.name),
        imageUrl: category.imageUrl,
        description: category.description,
        products: category.products.map(formatProduct),
      }))
      .filter((section) => section.products.length > 0);

    return NextResponse.json({ success: true, sections });
  } catch (error) {
    console.error('Error fetching category sections:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch category sections' },
      { status: 500 }
    );
  }
}
