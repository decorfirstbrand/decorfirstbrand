import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    // Get a few sample guest orders to see the structure
    const sampleGuestOrders = await prisma.order.findMany({
      where: {
        guestInfo: {
          not: null
        }
      },
      take: 5,
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Log the structure of guestInfo
    console.log('Sample guest orders:');
    sampleGuestOrders.forEach(order => {
      console.log('Order ID:', order.id);
      console.log('Guest Info:', order.guestInfo);
      console.log('Guest Info Type:', typeof order.guestInfo);
      if (order.guestInfo && typeof order.guestInfo === 'object' && 'phone' in order.guestInfo) {
        console.log('Guest Phone:', (order.guestInfo as { phone: string }).phone);
      }
      console.log('---');
    });

    return NextResponse.json({ 
      message: 'Check server console for debug info',
      orderCount: sampleGuestOrders.length
    });
  } catch (error: any) {
    console.error('Error debugging guest orders:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to debug guest orders' },
      { status: 500 }
    );
  }
}