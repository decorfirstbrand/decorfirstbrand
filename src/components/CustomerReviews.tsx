'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { StarIcon } from '@heroicons/react/20/solid';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import useEmblaCarousel from 'embla-carousel-react';
import AutoPlay from 'embla-carousel-autoplay';
import ImageModal from '@/components/ui/ImageModal';

interface ReviewMedia {
  id: string;
  url: string;
  type: string;
}

interface Review {
  id: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  image?: string;
  isFeatured?: boolean;
  media?: ReviewMedia[];
}

interface FeaturedReview {
  id: string;
  userName: string;
  userImage: string;
  rating: number;
  text: string;
  media: Array<{
    id: string;
    url: string;
    type: string;
  }>;
}

interface CustomerReviewsProps {
  reviews?: (Review | FeaturedReview)[];
}

// Type guard to check if a review is a FeaturedReview
function isFeaturedReview(review: Review | FeaturedReview): review is FeaturedReview {
  return (review as FeaturedReview).userName !== undefined;
}

// Convert FeaturedReview to Review format
function convertToReview(review: Review | FeaturedReview): Review {
  if (isFeaturedReview(review)) {
    return {
      id: review.id,
      name: review.userName,
      rating: review.rating,
      comment: review.text,
      date: '', // FeaturedReview doesn't have date, so we'll leave it empty
      image: review.userImage,
      isFeatured: true,
      media: review.media
    };
  }
  return review;
}

export default function CustomerReviews({ reviews: externalReviews }: CustomerReviewsProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: 'center',
      slidesToScroll: 1,
      breakpoints: {
        '(min-width: 1024px)': { slidesToScroll: 3 },
        '(min-width: 768px)': { slidesToScroll: 2 },
        '(min-width: 640px)': { slidesToScroll: 1 }
      }
    },
    [AutoPlay({ delay: 4000, stopOnInteraction: false })]
  );

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  useEffect(() => {
    if (!emblaApi) return;

    emblaApi.on('select', () => {
      setCanScrollPrev(emblaApi.canScrollPrev());
      setCanScrollNext(emblaApi.canScrollNext());
    });
  }, [emblaApi]);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // If external reviews are provided, use them directly
    if (externalReviews) {
      const convertedReviews = externalReviews.map(convertToReview);
      setReviews(convertedReviews.filter((review) => review.isFeatured));
      setLoading(false);
      return;
    }

    // Otherwise fetch reviews from API
    const fetchFeaturedReviews = async () => {
      try {
        const response = await fetch('/api/reviews/featured');
        const data = await response.json();

        if (data.success) {
          const convertedReviews = data.reviews.map(convertToReview);
          setReviews(convertedReviews.filter((review: Review) => review.isFeatured));
        } else {
          setError(data.error || 'Failed to fetch reviews');
        }
      } catch (error) {
        console.error('Error fetching featured reviews:', error);
        setError('Failed to load reviews. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedReviews();
  }, [externalReviews]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 text-gray-600">
        {error}
      </div>
    );
  }

  // Check if we have any featured reviews to display
  const featuredReviews = reviews.filter(review => review.isFeatured);
  if (featuredReviews.length === 0) {
    return null;
  }

  // const [reviews] = useState<Review[]>([
return (
  <section className="py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-indigo-50">
    {/* Decorative Background Elements */}
    <div className="absolute top-0 left-0 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
    <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
    <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-purple-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>

    <div className="max-w-7xl mx-auto relative z-10">
      {/* Premium Header */}
      <div className="text-center mb-16">
        {/* Trust Badge */}
        <div className="inline-flex items-center justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-indigo-400 rounded-full blur-md opacity-60 animate-pulse"></div>
            <div className="relative bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-2.5 rounded-full text-sm font-bold uppercase tracking-wider shadow-xl flex items-center gap-3">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
              </svg>
              <span>Verified Reviews</span>
            </div>
          </div>
        </div>

        {/* Main Title */}
        <h2 className="text-4xl sm:text-5xl font-extrabold text-gray-900 mb-4">
          What Our{' '}
          <span className="relative inline-block">
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Customers Say
            </span>
            <svg className="absolute -bottom-2 left-0 w-full" height="12" viewBox="0 0 300 12" fill="none">
              <path d="M0 8C75 8 75 4 150 4C225 4 225 8 300 8" stroke="#4F46E5" strokeWidth="3" strokeLinecap="round"/>
            </svg>
          </span>
        </h2>

        <p className="text-lg text-gray-600 max-w-3xl mx-auto mb-8">
          Real stories from our valued customers about their experience with our products
        </p>

        {/* Social Proof Stats */}
        <div className="flex flex-wrap justify-center gap-8 mt-10">
          <div className="flex items-center gap-3 bg-white/70 backdrop-blur-sm px-6 py-3 rounded-2xl shadow-lg border border-blue-100">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <StarIcon key={i} className="w-5 h-5 text-yellow-400 -mr-1" />
              ))}
            </div>
            <div className="h-8 w-px bg-gray-300"></div>
            <div className="text-left">
              <div className="text-2xl font-bold text-gray-900">4.9/5</div>
              <div className="text-xs text-gray-600">Average Rating</div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white/70 backdrop-blur-sm px-6 py-3 rounded-2xl shadow-lg border border-blue-100">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
              ✓
            </div>
            <div className="text-left">
              <div className="text-2xl font-bold text-gray-900">10K+</div>
              <div className="text-xs text-gray-600">Happy Customers</div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white/70 backdrop-blur-sm px-6 py-3 rounded-2xl shadow-lg border border-blue-100">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white font-bold text-xl">
              💚
            </div>
            <div className="text-left">
              <div className="text-2xl font-bold text-gray-900">98%</div>
              <div className="text-xs text-gray-600">Recommended</div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Carousel */}
      <div className="relative group/carousel">
        {/* Navigation Buttons */}
        <button
          onClick={() => emblaApi?.scrollPrev()}
          className={`absolute left-0 sm:-left-6 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 p-4 rounded-full shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 hover:scale-110 border-2 border-blue-100 ${!canScrollPrev ? 'opacity-40 cursor-not-allowed' : 'opacity-90 group-hover/carousel:opacity-100'}`}
          disabled={!canScrollPrev}
          aria-label="Previous reviews"
        >
          <ChevronLeft className="w-6 h-6 text-gray-800" />
        </button>

        <button
          onClick={() => emblaApi?.scrollNext()}
          className={`absolute right-0 sm:-right-6 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 p-4 rounded-full shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 hover:scale-110 border-2 border-blue-100 ${!canScrollNext ? 'opacity-40 cursor-not-allowed' : 'opacity-90 group-hover/carousel:opacity-100'}`}
          disabled={!canScrollNext}
          aria-label="Next reviews"
        >
          <ChevronRight className="w-6 h-6 text-gray-800" />
        </button>

        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex">
            {featuredReviews.map((review, index) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.15 }}
                className="flex-[0_0_100%] min-w-0 sm:flex-[0_0_50%] lg:flex-[0_0_33.33%] px-3"
              >
                <div className="group/card relative h-full">
                  {/* Glow Effect */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-3xl opacity-0 group-hover/card:opacity-20 blur-xl transition-all duration-500"></div>

                  {/* Card Container */}
                  <div className="relative h-full bg-white rounded-2xl shadow-xl group-hover/card:shadow-2xl transition-all duration-500 overflow-hidden border border-blue-100 group-hover/card:border-blue-300 transform group-hover/card:-translate-y-2">
                    {/* Verified Badge */}
                    <div className="absolute top-4 right-4 z-10">
                      <div className="relative">
                        <div className="absolute inset-0 bg-green-400 rounded-full blur-md opacity-60"></div>
                        <div className="relative bg-gradient-to-br from-green-400 to-emerald-500 text-white p-2 rounded-full shadow-lg">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* Quote Icon */}
                    <div className="absolute top-4 left-4 opacity-10">
                      <svg className="w-16 h-16 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z"/>
                      </svg>
                    </div>

                    <div className="p-6 pt-8">
                      {/* User Info */}
                      <div className="flex items-start gap-4 mb-6">
                        <div className="relative flex-shrink-0">
                          <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full blur-sm opacity-60"></div>
                          <div className="relative w-14 h-14 rounded-full overflow-hidden ring-4 ring-white shadow-lg">
                            <Image
                              src={review.image || '/images/user.png'}
                              alt={review.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 text-lg truncate">
                            {review.name}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <StarIcon
                                  key={i}
                                  className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400' : 'text-gray-300'}`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Review Text */}
                      <p className="text-gray-700 leading-relaxed mb-6 relative z-10 line-clamp-4">
                        "{review.comment}"
                      </p>

                      {/* Review Images */}
                      {review.media && review.media.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 mt-4">
                          {review.media.slice(0, 3).map((media, idx) => (
                            <div
                              key={media.id}
                              className="relative aspect-square rounded-xl overflow-hidden cursor-pointer group/img transform transition-all duration-300 hover:scale-105 hover:z-10"
                              onClick={() => setSelectedImage(media.url)}
                            >
                              <Image
                                src={media.url}
                                alt="Review media"
                                fill
                                className="object-cover"
                              />
                              {/* Overlay on hover */}
                              <div className="absolute inset-0 bg-black opacity-0 group-hover/img:opacity-30 transition-opacity duration-300"></div>
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity duration-300">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"/>
                                </svg>
                              </div>
                              {idx === 2 && review.media.length > 3 && (
                                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                  <span className="text-white font-bold text-lg">+{review.media.length - 3}</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                    </div>

                    {/* Bottom Accent Bar */}
                    <div className="h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>

    <ImageModal
      isOpen={!!selectedImage}
      onClose={() => setSelectedImage(null)}
      imageUrl={selectedImage || ''}
      alt="Review media"
    />

    <style jsx>{`
      @keyframes blob {
        0%, 100% { transform: translate(0, 0) scale(1); }
        33% { transform: translate(30px, -50px) scale(1.1); }
        66% { transform: translate(-20px, 20px) scale(0.9); }
      }

      .animate-blob {
        animation: blob 7s infinite;
      }

      .animation-delay-2000 {
        animation-delay: 2s;
      }

      .animation-delay-4000 {
        animation-delay: 4s;
      }
    `}</style>
  </section>
);

  
}