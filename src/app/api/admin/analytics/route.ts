import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.role || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // const days = parseInt(new URL(req.url).searchParams.get('days') || '30');
    // const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const url = new URL(req.url);
    const daysParam = url.searchParams.get('days') || '30';
    const offsetParam = url.searchParams.get('offset') || '0';
    
    const days = parseInt(daysParam);
    const offset = parseInt(offsetParam);
    
    let since: Date;
    let rangeDays: number;
    
    // Handle special cases for Today (0) and Yesterday (-1)
    if (days === 0 || days === -1) {
      // For today or yesterday, we calculate the start and end of the specific day
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() - offset); // offset 0 for today, 1 for yesterday
      
      // Set to start of the target day
      since = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
      rangeDays = 1;
    } else {
      // Standard behavior for days range
      since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      rangeDays = days;
    }

    // Fetch events in window
    const events = await prisma.analyticsEvent.findMany({
      where: { 
        createdAt: { 
          gte: since,
          // For single day queries, also set upper bound
          ...(rangeDays === 1 ? { 
            lt: new Date(since.getTime() + 24 * 60 * 60 * 1000) 
          } : {})
        } 
      },
    });

    // Aggregate helpers
    const countBy = (arr: any[], key: (e: any) => string | undefined) => {
      const map = new Map<string, number>();
      for (const e of arr) {
        const k = key(e);
        if (!k) continue;
        map.set(k, (map.get(k) || 0) + 1);
      }
      return Array.from(map.entries()).map(([k, v]) => ({ key: k, count: v }))
        .sort((a, b) => b.count - a.count);
    };

    const pageViews = events.filter(e => e.type === 'page_view');
    const topPages = countBy(pageViews, e => e.page).slice(0, 20);

    const categoryViews = events.filter(e => e.type === 'category_view');
    // const topCategories = countBy(categoryViews, e => e.categoryId || undefined).slice(0, 20);
    const categoryIds = Array.from(new Set(categoryViews.map(e => e.categoryId).filter(Boolean))) as string[];
    const categories = categoryIds.length 
      ? await prisma.category.findMany({
          where: { id: { in: categoryIds } },
          select: { id: true, name: true },
        })
      : [];
    const categoryNameById = new Map(categories.map(c => [c.id, c.name]));
    const topCategories = countBy(categoryViews, e => e.categoryId || undefined)
      .map(item => ({ 
        key: categoryNameById.get(item.key) || item.key, 
        count: item.count 
      }))
      .slice(0, 20);

    const subcategoryViews = events.filter(e => e.type === 'subcategory_view');
    // const topSubcategories = countBy(subcategoryViews, e => e.subCategoryId || undefined).slice(0, 20);
    const subcategoryIds = Array.from(new Set(subcategoryViews.map(e => e.subCategoryId).filter(Boolean))) as string[];
    const subcategories = subcategoryIds.length 
      ? await prisma.subCategory.findMany({
          where: { id: { in: subcategoryIds } },
          select: { id: true, name: true },
        })
      : [];
    const subcategoryNameById = new Map(subcategories.map(s => [s.id, s.name]));
    const topSubcategories = countBy(subcategoryViews, e => e.subCategoryId || undefined)
      .map(item => ({ 
        key: subcategoryNameById.get(item.key) || item.key, 
        count: item.count 
      }))
      .slice(0, 20);

    const productViews = events.filter(e => e.type === 'product_view');
    const topProductsRaw = countBy(productViews, e => e.productId || undefined).slice(0, 20);
    // Resolve product names for top products
    const productIds = topProductsRaw.map(tp => tp.key).filter(Boolean) as string[];
    const products = productIds.length
      ? await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, name: true },
        })
      : [];
    const nameById = new Map(products.map(p => [p.id, p.name]));
    const topProducts = topProductsRaw.map(tp => ({ ...tp, name: nameById.get(tp.key) || tp.key }));

    const addToCartEvents = events.filter(e => e.type === 'add_to_cart');
    const addToCartByUserType = {
      user: addToCartEvents.filter(e => e.userType === 'user').length,
      guest: addToCartEvents.filter(e => e.userType === 'guest').length,
      total: addToCartEvents.length,
    };

    // Add-to-cart by category (resolve via products)
    const addToCartProductIds = Array.from(new Set(addToCartEvents.map(e => e.productId).filter(Boolean))) as string[];
    const addToCartProducts = addToCartProductIds.length
      ? await prisma.product.findMany({
          where: { id: { in: addToCartProductIds } },
          select: { id: true, category: { select: { id: true, name: true } } },
        })
      : [];
    const categoryByProduct = new Map(addToCartProducts.map(p => [p.id, p.category?.name || 'Unknown']));
    const addToCartByCategoryRaw = countBy(addToCartEvents, e => {
      const pid = e.productId || undefined;
      return pid ? (categoryByProduct.get(pid) || 'Unknown') : undefined;
    }).slice(0, 15);

    // Orders (use authoritative Order model)
    const ordersSince = await prisma.order.findMany({
      where: { createdAt: { gte: since } },
      select: { id: true, total: true, userId: true, paymentStatus: true },
      orderBy: { createdAt: 'desc' },
    });
    const ordersSummary = {
      totalOrders: ordersSince.length,
      completed: ordersSince.filter(o => o.paymentStatus === 'completed').length,
      byUserType: {
        user: ordersSince.filter(o => !!o.userId).length,
        guest: ordersSince.filter(o => !o.userId).length,
      },
      revenue: ordersSince
        .filter(o => o.paymentStatus === 'completed')
        .reduce((sum, o) => sum + (o.total || 0), 0),
    };

    // Distinct user/guest visitors in window based on events
    const distinctUsers = new Set(events.map(e => e.userId).filter(Boolean));
    const distinctGuests = new Set(events.map(e => e.visitorId).filter(Boolean));
    const userTypesSummary = {
      distinctUsers: distinctUsers.size,
      distinctGuests: distinctGuests.size,
      totalDistinct: distinctUsers.size + distinctGuests.size,
    };

    // Daily page views time series (zero-filled across range)
    const byDay = new Map<string, number>();
    for (const e of pageViews) {
      const d = new Date(e.createdAt);
      const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString();
      byDay.set(key, (byDay.get(key) || 0) + 1);
    }
    const dailyPageViews: { date: string; count: number }[] = [];
    for (let i = 0; i <= days; i++) {
      const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000);
      const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString();
      dailyPageViews.push({ date: key, count: byDay.get(key) || 0 });
    }

    // Daily distinct visitors (by visitorId) time series
    const visitorsByDay = new Map<string, Set<string>>();
    for (const e of events) {
      const d = new Date(e.createdAt);
      const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString();
      const set = visitorsByDay.get(key) || new Set<string>();
      if (e.visitorId) set.add(e.visitorId);
      visitorsByDay.set(key, set);
    }
    const dailyVisitors: { date: string; count: number }[] = [];
    for (let i = 0; i <= days; i++) {
      const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000);
      const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString();
      dailyVisitors.push({ date: key, count: (visitorsByDay.get(key)?.size || 0) });
    }

    // Referrers and user agents from metadata
    const topReferrers = countBy(events, e => (e.metadata && (e.metadata as any).referer) || undefined).slice(0, 20);
    const topUserAgents = countBy(events, e => (e.metadata && (e.metadata as any).userAgent) || undefined).slice(0, 10);

    // Device breakdown (approximate)
    const isMobileUA = (ua?: string) => !!ua && /Mobi|Android|iPhone|iPad/i.test(ua);
    let mobile = 0, desktop = 0;
    for (const e of events) {
      const ua = (e.metadata && (e.metadata as any).userAgent) as string | undefined;
      if (!ua) continue;
      if (isMobileUA(ua)) mobile++; else desktop++;
    }
    const deviceBreakdown = { mobile, desktop };

    // Funnel and conversions
    const purchasesCompleted = ordersSummary.completed;
    const funnel = {
      pageViews: pageViews.length,
      productViews: productViews.length,
      addToCart: addToCartEvents.length,
      purchases: purchasesCompleted,
    };
    const safeDiv = (a: number, b: number) => (b > 0 ? +(a / b).toFixed(3) : 0);
    const conversionRates = {
      productFromPage: safeDiv(funnel.productViews, funnel.pageViews),
      cartFromProduct: safeDiv(funnel.addToCart, funnel.productViews),
      purchaseFromPage: safeDiv(funnel.purchases, funnel.pageViews),
    };

    // Sessions by visitorId per day for bounce/landing/exit analysis
    const pvAsc = [...pageViews].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
    type Sess = { pages: string[] };
    const sessions = new Map<string, Sess>();
    for (const e of pvAsc) {
      const d = new Date(e.createdAt);
      const dayKey = new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString();
      const actor = e.visitorId || e.userId || 'unknown';
      if (!actor) continue;
      const key = `${actor}:${dayKey}`;
      const sess = sessions.get(key) || { pages: [] };
      if (e.page) sess.pages.push(e.page);
      sessions.set(key, sess);
    }
    let bounces = 0;
    let totalPages = 0;
    const landingCounts = new Map<string, number>();
    const exitCounts = new Map<string, number>();
    sessions.forEach(s => {
      if (s.pages.length === 1) bounces++;
      totalPages += s.pages.length;
      const first = s.pages[0];
      const last = s.pages[s.pages.length - 1];
      if (first) landingCounts.set(first, (landingCounts.get(first) || 0) + 1);
      if (last) exitCounts.set(last, (exitCounts.get(last) || 0) + 1);
    });
    const bounceRate = sessions.size > 0 ? +(bounces / sessions.size).toFixed(3) : 0;
    const averagePagesPerSession = sessions.size > 0 ? +(totalPages / sessions.size).toFixed(2) : 0;
    const landingPagesTop = Array.from(landingCounts.entries()).map(([k, v]) => ({ key: k, count: v }))
      .sort((a, b) => b.count - a.count).slice(0, 15);
    const exitPagesTop = Array.from(exitCounts.entries()).map(([k, v]) => ({ key: k, count: v }))
      .sort((a, b) => b.count - a.count).slice(0, 15);

    return NextResponse.json({
      // rangeDays: days,
      rangeDays: rangeDays,
      userTypesSummary,
      dailyPageViews,
      dailyVisitors,
      topPages,
      topCategories,
      topSubcategories,
      topProducts,
      topReferrers,
      topUserAgents,
      deviceBreakdown,
      funnel,
      conversionRates,
      addToCartByUserType,
      addToCartByCategory: addToCartByCategoryRaw,
      landingPagesTop,
      exitPagesTop,
      bounceRate,
      averagePagesPerSession,
      ordersSummary,
    });
  } catch (error) {
    console.error('Error building analytics:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}