import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    // Fetch total orders and calculate revenue
    const orders = await prisma.order.findMany({
      select: {
        total: true,
        status: true,
        createdAt: true
      },
      where: {
        paymentStatus: 'completed'
      }
    });

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);

    // Get orders from last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentOrders = orders.filter(order => 
      new Date(order.createdAt) >= thirtyDaysAgo
    );

    const recentRevenue = recentOrders.reduce((sum, order) => sum + order.total, 0);

    // Calculate percentage changes
    const previousThirtyDays = orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      return orderDate >= new Date(thirtyDaysAgo.getTime() - 30 * 24 * 60 * 60 * 1000) &&
             orderDate < thirtyDaysAgo;
    });

    const previousRevenue = previousThirtyDays.reduce((sum, order) => sum + order.total, 0);
    const revenueGrowth = previousRevenue === 0 ? 100 :
      ((recentRevenue - previousRevenue) / previousRevenue) * 100;

    // Get active banners count
    const activeBanners = await prisma.banner.count({
      where: { status: 'active' }
    });

    // Get user statistics
    const totalUsers = await prisma.user.count();
    const recentUsers = await prisma.user.count({
      where: {
        createdAt: {
          gte: thirtyDaysAgo
        }
      }
    });

    // Get order status distribution
    const orderStatusCounts = orders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Get active announcements count
    const activeAnnouncements = await prisma.announcement.count({
      where: { status: 'active' }
    });

    // Get active products count
    const activeProducts = await prisma.product.count({
      where: { status: 'active' }
    });

    // Get active coupons count
    const now = new Date();
    const activeCoupons = await prisma.coupon.count({
      where: {
        isActive: true,
        startDate: {
          lte: now
        },
        endDate: {
          gte: now
        }
      }
    });
    
    console.log(`Active coupons count: ${activeCoupons}`);

    // Get active feature videos count
    const activeFeatureVideos = await prisma.featureVideo.count({
      where: { isActive: true }
    });

    // Get daily visits for the last 30 days
    const dailyVisits = await prisma.dailyVisit.findMany({
      where: {
        date: {
          gte: thirtyDaysAgo
        }
      },
      orderBy: {
        date: 'asc'
      }
    });

    // Transform the data for frontend
    const formattedVisits = dailyVisits.map(visit => ({
      date: visit.date,
      visits: visit.count
    }));

    // Get daily user registrations for the last 30 days
    const dailyUsers = await prisma.user.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: {
          gte: thirtyDaysAgo
        }
      },
      _count: true,
      orderBy: {
        createdAt: 'asc'
      }
    });

    // Transform user growth data
    const userGrowth = dailyUsers.map(day => ({
      date: day.createdAt,
      users: day._count
    }));

    // Calculate daily revenue for the last 30 days
    const dailyRevenue = await prisma.order.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: {
          gte: thirtyDaysAgo
        },
        paymentStatus: 'completed'
      },
      _sum: {
        total: true
      }
    });

    // Transform and sort daily revenue data by amount
    const formattedDailyRevenue = dailyRevenue
      .map(day => ({
        date: day.createdAt,
        revenue: day._sum.total || 0
      }))
      .sort((a, b) => b.revenue - a.revenue); // Sort by revenue in descending order

    // Get most ordered products with completed payments
    const topProducts = await prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        order: {
          paymentStatus: 'completed'
        }
      },
      _sum: {
        quantity: true
      },
      orderBy: {
        _sum: {
          quantity: 'desc'
        }
      },
      take: 5
    });

    const topProductsWithNames = await Promise.all(
      topProducts.map(async (item) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          select: { name: true }
        });
        return {
          name: product?.name || 'Unknown Product',
          orderCount: item._sum.quantity || 0,
          paymentStatus: 'completed'
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        totalOrders,
        totalRevenue,
        recentRevenue,
        revenueGrowth,
        activeBanners,
        totalUsers,
        recentUsers,
        orderStatusCounts,
        activeAnnouncements,
        activeProducts,
        activeCoupons,
        activeFeatureVideos,
        dailyVisits: formattedVisits,
        dailyRevenue: formattedDailyRevenue,
        userGrowth,
        topProducts: topProductsWithNames
      }
    });

  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}

// Helper function to get analytics data
async function getAnalyticsData(thirtyDaysAgo: Date) {
  try {
    // Get product views for the last 30 days
    const productViews = await prisma.productView.findMany({
      where: {
        createdAt: {
          gte: thirtyDaysAgo
        }
      },
      include: {
        product: {
          select: {
            name: true
          }
        }
      }
    });

    // Get cart additions for the last 30 days
    const cartAdditions = await prisma.cartAddition.findMany({
      where: {
        createdAt: {
          gte: thirtyDaysAgo
        }
      },
      include: {
        product: {
          select: {
            name: true
          }
        }
      }
    });

    // Get user activities for the last 30 days
    const userActivities = await prisma.userActivity.findMany({
      where: {
        createdAt: {
          gte: thirtyDaysAgo
        }
      }
    });

    // Group product views by product
    const productViewCounts: Record<string, { name: string; views: number }> = {};
    productViews.forEach(view => {
      const productId = view.productId;
      if (!productViewCounts[productId]) {
        productViewCounts[productId] = {
          name: view.product.name,
          views: 0
        };
      }
      productViewCounts[productId].views += 1;
    });

    // Get top viewed products
    const topViewedProducts = Object.entries(productViewCounts)
      .sort(([, a], [, b]) => b.views - a.views)
      .slice(0, 5)
      .map(([productId, data]) => ({
        productId,
        name: data.name,
        views: data.views
      }));

    // Group cart additions by product
    const cartAdditionCounts: Record<string, { name: string; additions: number; quantity: number }> = {};
    cartAdditions.forEach(addition => {
      const productId = addition.productId;
      if (!cartAdditionCounts[productId]) {
        cartAdditionCounts[productId] = {
          name: addition.product.name,
          additions: 0,
          quantity: 0
        };
      }
      cartAdditionCounts[productId].additions += 1;
      cartAdditionCounts[productId].quantity += addition.quantity;
    });

    // Get top added to cart products
    const topCartProducts = Object.entries(cartAdditionCounts)
      .sort(([, a], [, b]) => b.additions - a.additions)
      .slice(0, 5)
      .map(([productId, data]) => ({
        productId,
        name: data.name,
        additions: data.additions,
        quantity: data.quantity
      }));

    // Group user activities by type
    const activityCounts: Record<string, number> = {};
    userActivities.forEach(activity => {
      const activityType = activity.activity;
      activityCounts[activityType] = (activityCounts[activityType] || 0) + 1;
    });

    // Get daily activity counts
    const dailyActivities = await prisma.userActivity.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: {
          gte: thirtyDaysAgo
        }
      },
      _count: true,
      orderBy: {
        createdAt: 'asc'
      }
    });

    const formattedDailyActivities = dailyActivities.map(activity => ({
      date: activity.createdAt,
      count: activity._count
    }));

    // Get user login vs guest activity
    const loggedInUsers = userActivities.filter(activity => activity.userId).length;
    const guestUsers = userActivities.filter(activity => activity.sessionId && !activity.userId).length;

    return {
      topViewedProducts,
      topCartProducts,
      activityCounts,
      dailyActivities: formattedDailyActivities,
      userDistribution: {
        loggedIn: loggedInUsers,
        guest: guestUsers
      }
    };
  } catch (error) {
    console.error('Error fetching analytics data:', error);
    return {
      topViewedProducts: [],
      topCartProducts: [],
      activityCounts: {},
      dailyActivities: [],
      userDistribution: {
        loggedIn: 0,
        guest: 0
      }
    };
  }
}