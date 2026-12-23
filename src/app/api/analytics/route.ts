import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

// POST /api/analytics - record a generic analytics event
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();

    const {
      type,
      page,
      categoryId,
      subCategoryId,
      productId,
      orderId,
      visitorId,
      metadata,
    } = body;

    if (!type) {
      return NextResponse.json({ error: 'type is required' }, { status: 400 });
    }

    const userId = session?.user?.id || null;
    const userType = userId ? 'user' : 'guest';

    const userAgent = req.headers.get('user-agent') || undefined;
    const referer = req.headers.get('referer') || undefined;

    // Basic server-side deduplication to prevent double-counting
    const dedupWindowMs = 5000; // 5s window to guard against StrictMode double effects and quick re-renders
    const since = new Date(Date.now() - dedupWindowMs);
    const baseWhere: any = {
      createdAt: { gte: since },
      type,
    };
    if (visitorId) {
      baseWhere.visitorId = visitorId;
    } else if (userId) {
      baseWhere.userId = userId;
    }
    // Narrow dedup keys by event type
    switch (type) {
      case 'page_view':
        if (page) baseWhere.page = page;
        break;
      case 'product_view':
        if (productId) baseWhere.productId = productId;
        break;
      case 'category_view':
        if (categoryId) baseWhere.categoryId = categoryId;
        break;
      case 'subcategory_view':
        if (subCategoryId) baseWhere.subCategoryId = subCategoryId;
        break;
      case 'add_to_cart':
        if (productId) baseWhere.productId = productId;
        break;
      case 'purchase':
        if (orderId) baseWhere.orderId = orderId;
        break;
      default:
        break;
    }

    const existing = await prisma.analyticsEvent.findFirst({ where: baseWhere });
    if (existing) {
      return NextResponse.json({ success: true, deduped: true, id: existing.id });
    }

    const event = await prisma.analyticsEvent.create({
      data: {
        type,
        page,
        categoryId,
        subCategoryId,
        productId,
        orderId,
        visitorId,
        userId: userId || undefined,
        userType,
        metadata: {
          ...(metadata || {}),
          userAgent,
          referer,
        },
      },
    });

    return NextResponse.json({ success: true, id: event.id });
  } catch (error) {
    console.error('Error recording analytics event:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}