import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { v2 as cloudinary } from 'cloudinary';
import { generateSlug } from '@/utils/slug';

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.NEXT_PUBLIC_CLOUDINARY_API_SECRET
});

// Cache duration in seconds (reduced for testing)
const CACHE_DURATION = 10; // 10 seconds instead of 5 minutes

// Use global variables to ensure cache is shared across requests
if (!global.cachedCategories) {
  global.cachedCategories = null;
}
if (!global.lastCacheTime) {
  global.lastCacheTime = 0;
}

// Function to invalidate the cache
export const invalidateCache = () => {
  global.cachedCategories = null;
  global.lastCacheTime = 0;
  console.log('Cache invalidated at:', new Date().toISOString());
};

export async function GET() {
  try {
    const now = Date.now();
    
    // Return cached data if it's still valid
    if (global.cachedCategories && (now - global.lastCacheTime) / 1000 < CACHE_DURATION) {
      console.log('Returning cached categories from:', new Date(global.lastCacheTime).toISOString());
      return NextResponse.json({ success: true, categories: global.cachedCategories });
    }

    console.log('Fetching fresh categories data at:', new Date().toISOString());
    // Ensure database connection is active
    await prisma.$connect();

    // Optimize query by selecting only needed fields and using a single query
    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        imageUrl: true,
        status: true,
        _count: {
          select: { products: true }
        },
        subCategories: {
          select: {
            id: true,
            name: true,
            description: true,
            imageUrl: true,
            status: true,
            _count: {
              select: { products: true }
            }
          }
        }
      }
    });

    if (!categories || categories.length === 0) {
      console.error('No categories found');
      return NextResponse.json({ success: false, error: 'No categories found' }, { status: 404 });
    }

    // Transform the data efficiently using a single map operation
    const formattedCategories = categories.map(category => ({
      id: category.id,
      name: category.name,
      slug: generateSlug(category.name),
      description: category.description,
      imageUrl: category.imageUrl,
      status: category.status,
      count: category._count.products,
      subCategories: category.subCategories.map(sub => ({
        id: sub.id,
        name: sub.name,
        slug: generateSlug(sub.name),
        description: sub.description,
        imageUrl: sub.imageUrl,
        status: sub.status,
        count: sub._count.products
      }))
    }));

    // Update cache
    global.cachedCategories = formattedCategories;
    global.lastCacheTime = now;

    console.log('Categories data cached at:', new Date(now).toISOString());
    return NextResponse.json({ success: true, categories: formattedCategories });
  } catch (error: any) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch categories. Please try again later.' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const { name, description, imageUrl, status, subcategories } = data;

    if (!name || !imageUrl) {
      return NextResponse.json(
        { success: false, error: 'Name and image are required' },
        { status: 400 }
      );
    }

    const category = await prisma.category.create({
      data: {
        name,
        description,
        imageUrl,
        status: status || 'active',
        subCategories: {
          create: subcategories?.map((sub: any) => ({
            name: sub.name,
            description: sub.description,
            imageUrl: sub.imageUrl,
            status: 'active'
          })) || []
        }
      },
      include: {
        subCategories: true
      }
    });

    // Invalidate the cache when a new category is created
    invalidateCache();

    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const data = await req.json();
    const { id, name, description, imageUrl, status } = data;

    if (!id || !name) {
      return NextResponse.json(
        { success: false, error: 'ID and name are required' },
        { status: 400 }
      );
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        name,
        description,
        imageUrl,
        status
      }
    });

    // Invalidate the cache when a category is updated
    invalidateCache();

    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const data = await req.json();
    const { id } = data;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Category ID is required' },
        { status: 400 }
      );
    }

    const category = await prisma.category.delete({
      where: { id }
    });

    // Invalidate the cache when a category is deleted
    invalidateCache();

    return NextResponse.json({ success: true, category });
  }

catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}