import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.NEXT_PUBLIC_CLOUDINARY_API_SECRET
});


export async function GET(
  request: Request,
  context: { params: { productId: string } }
) {
  try {
    await prisma.$connect();
    const { productId } = context.params;

    // Validate productId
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

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: actualId }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Fetch all reviews for the product
    const reviews = await prisma.review.findMany({
      where: {
        productId: actualId,
      },
      include: {
        user: {
          select: {
            name: true,
          },
        },
        product: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Calculate review statistics (actual + admin baseline ratings)
    const actualReviewCount = reviews.length;
    const actualRatingSum = reviews.reduce((sum: number, review) => sum + review.rating, 0);
    const adminRatingCount = Math.max(0, product.ratingCount ?? 0);
    const adminRatingStar = Math.min(5, Math.max(0, product.ratingStar ?? 0));
    const totalReviews = actualReviewCount + adminRatingCount;
    const averageRating =
      totalReviews > 0
        ? ((adminRatingStar * adminRatingCount) + actualRatingSum) / totalReviews
        : 0;

    // Start distribution from actual reviews
    const ratingDistribution = reviews.reduce((dist: { [key: number]: number }, review) => {
      dist[review.rating] = (dist[review.rating] || 0) + 1;
      return dist;
    }, {});

    // Add admin baseline into nearest whole-star bucket so summary bars match displayed rating/count.
    if (adminRatingCount > 0) {
      const adminBucket = Math.min(5, Math.max(1, Math.round(adminRatingStar)));
      ratingDistribution[adminBucket] = (ratingDistribution[adminBucket] || 0) + adminRatingCount;
    }

    // Calculate percentages for each rating
    const ratingPercentages = Object.entries(ratingDistribution).reduce(
      (acc: { [key: string]: number }, [rating, count]) => {
        acc[rating] = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
        return acc;
      },
      {}
    );

    // Count media files
    const mediaCount = reviews.reduce(
      (count, review) => {
        count.photo += review.photos.length;
        return count;
      },
      { photo: 0 }
    );

    // The review list shows reviews from all products, paginated
    const { searchParams } = new URL(request.url);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '5') || 5));
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);

    const [allReviewsCount, pagedReviews] = await Promise.all([
      prisma.review.count(),
      prisma.review.findMany({
        include: {
          user: { select: { name: true } },
          product: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    // Format reviews for response
    const formattedReviews = pagedReviews.map((review) => ({
      id: review.id,
      productId: review.productId,
      productName: review.product?.name,
      userId: review.userId,
      userName: review.user?.name || review.guestName || 'Anonymous',
      rating: review.rating,
      text: review.text,
      adminNotes: review.adminNotes,
      media: review.photos.map((photo) => ({
        id: Math.random().toString(36).substr(2, 9),
        type: 'photo' as const,
        url: photo,
      })),
      createdAt: review.createdAt.toISOString(),
      isVerified: !!review.userId,
      isHidden: false,
      reportCount: 0,
    }));

    return NextResponse.json({
      reviews: formattedReviews,
      pagination: {
        page,
        limit,
        total: allReviewsCount,
        totalPages: Math.max(1, Math.ceil(allReviewsCount / limit)),
      },
      stats: {
        totalReviews,
        averageRating,
        ratingDistribution: ratingPercentages,
        mediaCount,
      },
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

export async function POST(
  request: Request,
  context: { params: { productId: string } }
) {
  try {
    await prisma.$connect();
    const { productId } = context.params;

    // Validate productId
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

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: actualId }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const rating = parseInt(formData.get('rating') as string);
    const text = formData.get('text') as string;
    const photos = formData.getAll('photos') as File[];
    
    // Upload photos to Cloudinary
    const uploadPromises = photos.map(async (photo) => {
      if (!(photo instanceof File)) return null;
      
      const buffer = await photo.arrayBuffer();
      const base64Data = Buffer.from(buffer).toString('base64');
      const dataURI = `data:${photo.type};base64,${base64Data}`;
      
      try {
        const result = await cloudinary.uploader.upload(dataURI, {
          folder: 'reviews',
          resource_type: 'auto'
        });
        return result.secure_url;
      } catch (error) {
        console.error('Error uploading to Cloudinary:', error);
        return null;
      }
    });
    
    const uploadedPhotos = (await Promise.all(uploadPromises)).filter(url => url !== null) as string[];
    
    // Logged-in users are linked to the review; guests must provide a name
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id || null;
    const guestName = ((formData.get('guestName') as string) || '').trim().slice(0, 60);

    if (!userId && !guestName) {
      return NextResponse.json(
        { error: 'Please enter your name' },
        { status: 400 }
      );
    }

    // Validate required fields
    if (!actualId || !rating || !text) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate rating range
    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    // Create the review
    const review = await prisma.review.create({
      data: {
        userId,
        guestName: userId ? null : guestName,
        productId: actualId,
        rating,
        text,
        photos: uploadedPhotos || []
      },
      include: {
        user: {
          select: {
            name: true
          }
        },
        product: {
          select: {
            name: true
          }
        }
      }
    });

    const reviewerName = review.user?.name || review.guestName || 'Anonymous';

    // Create notification for admin
    await prisma.adminNotification.create({
      data: {
        type: 'review',
        title: 'New Product Review',
        message: `A new review has been submitted for ${review.product.name} by ${reviewerName}`,
        isRead: false,
        metadata: {
          reviewId: review.id,
          productId: review.productId,
          rating: review.rating,
          customerName: reviewerName,
          productName: review.product.name
        }
      }
    });

    // Format the review response
    const formattedReview = {
      id: review.id,
      productId: review.productId,
      userId: review.userId,
      userName: reviewerName,
      rating: review.rating,
      text: review.text,
      media: review.photos.map((photo) => ({
        id: Math.random().toString(36).substr(2, 9),
        type: 'photo' as const,
        url: photo,
      })),
      createdAt: review.createdAt.toISOString(),
      isVerified: !!review.userId,
      isHidden: false,
      reportCount: 0
    };

    return NextResponse.json({
      success: true,
      review: formattedReview
    });
  } catch (error) {
    console.error('Error creating review:', error);
    return NextResponse.json(
      { error: 'Failed to submit review' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}