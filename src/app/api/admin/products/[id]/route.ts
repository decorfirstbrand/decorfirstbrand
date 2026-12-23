import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

// GET /api/admin/products/:id
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.role || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        subCategory: true,
        sizes: true
      }
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ product });

  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/products/:id
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.role || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await request.json();
    const { id } = params;
    const productId = id;

    const baseUpdateData: any = {
      name: data.name,
      nickname: data.nickname,
      images: data.images,
      oldPrice: data.oldPrice,
      price: data.price,
      stock: data.stock,
      isLimitedTimeDeal: data.isLimitedTimeDeal,
      isBestSeller: data.isBestSeller,
      isHeroProduct: data.isHeroProduct,
      isTrendingBedsheet: data.isTrendingBedsheet,
      isTrendingFittedbedsheet: data.isTrendingFittedbedsheet,
      isBestsellerBedsheet: data.isBestsellerBedsheet,
      isBestsellerFittedbedsheet: data.isBestsellerFittedbedsheet,
      isNewArrival: data.isNewArrival,
      isTop10: data.isTop10,
      isTop20: data.isTop20,
      isLimitted: data.isLimitted,
      ratingCount: data.ratingCount ?? null,
      ratingStar: data.ratingStar ?? null,
      codEligible: data.codEligible ?? true,
      weeklySales: data.weeklySales,
      sizes: {
        deleteMany: {},
        create: data.sizes?.map((size: any) => ({
          size: size.size,
          description: size.description,
          uniqueFeatures: size.uniqueFeatures,
          productDetails: size.productDetails,
          careInstructions: size.careInstructions,
          deliveryReturns: size.deliveryReturns,
          oldPrice: size.oldPrice,
          price: size.price,
          stock: size.stock,
          isLimitedTimeDeal: size.isLimitedTimeDeal,
          dealStartTime: size.dealStartTime,
          dealEndTime: size.dealEndTime,
          dealQuantityLimit: size.dealQuantityLimit
        })) || []
      }
    };

    if (data.categoryId) {
      baseUpdateData.category = { connect: { id: data.categoryId } };
    }
    if (typeof data.subCategoryId !== 'undefined') {
      baseUpdateData.subCategory = data.subCategoryId
        ? { connect: { id: data.subCategoryId } }
        : { disconnect: true };
    }
    if (typeof data.status !== 'undefined') {
      baseUpdateData.status = data.status;
    }
    if (typeof data.dealStartTime !== 'undefined') {
      baseUpdateData.dealStartTime = data.dealStartTime;
    }
    if (typeof data.dealEndTime !== 'undefined') {
      baseUpdateData.dealEndTime = data.dealEndTime;
    }
    if (typeof data.dealQuantityLimit !== 'undefined') {
      baseUpdateData.dealQuantityLimit = data.dealQuantityLimit;
    }

    let product;
    try {
      product = await prisma.product.update({
        where: { id: productId },
        data: baseUpdateData,
        include: {
          category: true,
          subCategory: true,
          sizes: true
        }
      });
    } catch (err: any) {
      const message = String(err?.message || '');
      const isSchemaMismatch =
        message.includes('Unknown argument `ratingCount`') ||
        message.includes('Unknown argument `ratingStar`') ||
        message.includes('Unknown argument `codEligible`') ||
        message.includes('Unknown argument `isTop20`');

      if (!isSchemaMismatch) {
        throw err;
      }

      // Fallback for environments where Prisma client/schema isn't regenerated yet.
      delete baseUpdateData.ratingCount;
      delete baseUpdateData.ratingStar;
      delete baseUpdateData.codEligible;
      delete baseUpdateData.isTop20;

      product = await prisma.product.update({
        where: { id: productId },
        data: baseUpdateData,
        include: {
          category: true,
          subCategory: true,
          sizes: true
        }
      });
    }

    return NextResponse.json({ product, message: "Product updated successfully" });

  } catch (error) {
    console.error('Error updating product:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/products/:id
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.role || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const productId = params.id;
    // First delete all associated order items
    await prisma.orderItem.deleteMany({
      where: { productId }
    });
    // Then delete the product
    await prisma.product.delete({
      where: { id: productId }
    });

    return NextResponse.json({ message: "Product deleted successfully" });

  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
