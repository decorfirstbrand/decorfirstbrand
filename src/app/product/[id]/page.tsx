"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { useRouter, useParams } from 'next/navigation';
import { getLowestPriceSize } from '@/lib/productPricing';
import { Share2, X, Plus, ZoomIn } from 'lucide-react';
import ImageModal from '@/components/ui/ImageModal';
import ProductCard from '@/components/shop/ProductCard';
import Layout from '@/components/layout/Layout';
import { Loader2 } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import Toast from '@/components/ui/Toast';
import { Review, ReviewStats } from '@/types/review';
import { useSession } from 'next-auth/react';
import AnimatedEye from '@/components/ui/AnimatedEye';
import CountdownTimer from '@/components/ui/CountdownTimer';
import Preloader from '@/components/ui/preloader';

const REVIEWS_PER_PAGE = 5;

interface Specifications {
  [key: string]: string | undefined;
  dimensions?: string;
}

interface ProductSize {
  id: string;
  size: string;
  description?: string;
  uniqueFeatures?: string;
  // productDetails?: { [key: string]: string };
  productDetails?: string;
  careInstructions?: string;
  deliveryReturns?: string;
  oldPrice?: number;
  price: number;
  stock: number;
  isLimitedTimeDeal: boolean;

  dealStartTime?: Date;
  dealEndTime?: Date;
  dealQuantityLimit?: number;
}

interface Product {
  id: string;
  name: string;
  nickname?: string;
  description?: string;
  isLimitted?: boolean;
  images: string[];
  category: {
    id: string;
    name: string;
  };
  subCategory?: {
    id: string;
    name: string;
  };
  oldPrice?: number;
  price: number;
  stock: number;
  status: string;
  isLimitedTimeDeal: boolean;
  dealStartTime?: Date;
  dealEndTime?: Date;
  dealQuantityLimit?: number;
  isBestSeller: boolean;
  isHeroProduct: boolean;
  isTrendingBedsheet: boolean;
  isTrendingFittedbedsheet: boolean;
  isBestsellerBedsheet: boolean;
  isBestsellerFittedbedsheet: boolean;
  isNewArrival: boolean;
  weeklySales: number;
  sizes: ProductSize[];
  reviews: Review[];
  rating?: number;
  reviewCount?: number;
  ratingCount?: number;
  ratingStar?: number;
  codEligible?: boolean;
}

export default function ProductPage() {
  const router = useRouter();
  const { addToCart, cartItems } = useCart();
  const param = useParams();
  const productId = Array.isArray(param?.id) ? param.id[0] : param?.id ?? '';

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeSection, setActiveSection] = useState<string>('');
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [reviewPhotos, setReviewPhotos] = useState<File[]>([]);
  const [reviewPhotoUrls, setReviewPhotoUrls] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const { data: session } = useSession();
  const [showToast, setShowToast] = useState(false);
  const relatedProductsRef = useRef<HTMLDivElement>(null);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);
  const [reviewGuestName, setReviewGuestName] = useState('');
  const [reviewStats, setReviewStats] = useState<ReviewStats>({
    totalReviews: 0,
    averageRating: 0,
    ratingDistribution: {},
    mediaCount: { photo: 0, video: 0 }
  });
  const [viewerCount, setViewerCount] = useState<number>(Math.floor(Math.random() * 15) + 10);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isSizeModalOpen, setIsSizeModalOpen] = useState(false);
  const [modalSize, setModalSize] = useState('');
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState('');
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);

  const selectedSizeData = product?.sizes.find(s => s.size === selectedSize);
  const prepaidDiscount = selectedSizeData ? Math.round(selectedSizeData.Price * 0.15) : 0;
  
  const displayReviewCount = (() => {
  if (!product) return 0;
  return product.reviewCount ?? 0;
})();

const displayRating = (() => {
  if (!product) return 0;
  return product.rating ?? 0;
})();

const generateRatingDistribution = (avgRating: number, totalReviews: number) => {
  if (!totalReviews || !avgRating) return { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  // Generate weights that will produce the target average
  const weights = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  
  if (avgRating >= 4.5) {
    weights[5] = 0.78; weights[4] = 0.22; weights[3] = 0; weights[2] = 0; weights[1] = 0;
  } else if (avgRating >= 4.0) {
    weights[5] = 0.58; weights[4] = 0.28; weights[3] = 0.14; weights[2] = 0; weights[1] = 0;
  } else if (avgRating >= 3.5) {
    weights[5] = 0.35; weights[4] = 0.30; weights[3] = 0.35; weights[2] = 0; weights[1] = 0;
  } else if (avgRating >= 3.0) {
    weights[5] = 0.20; weights[4] = 0.25; weights[3] = 0.55; weights[2] = 0; weights[1] = 0;
  } else if (avgRating >= 2.0) {
    weights[5] = 0.05; weights[4] = 0.10; weights[3] = 0.20; weights[2] = 0.40; weights[1] = 0.25;
  } else {
    weights[5] = 0.02; weights[4] = 0.05; weights[3] = 0.10; weights[2] = 0.30; weights[1] = 0.53;
  }

  return {
    5: Math.round(weights[5] * 100),
    4: Math.round(weights[4] * 100),
    3: Math.round(weights[3] * 100),
    2: Math.round(weights[2] * 100),
    1: Math.round(weights[1] * 100),
  };
};



  const handleRemovePhoto = (index: number) => {
    setReviewPhotos(prevPhotos => prevPhotos.filter((_, i) => i !== index));
  };

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/products/${productId}`);
      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      // Transform the features, details, and care instructions if they're strings
      const transformedProduct = {
        ...data.product,
        uniqueFeatures: data.product.uniqueFeatures ?
          (typeof data.product.uniqueFeatures === 'string' ?
            data.product.uniqueFeatures.split('\n') :
            data.product.uniqueFeatures) :
          [],
        careInstructions: data.product.careInstructions ?
          (typeof data.product.careInstructions === 'string' ?
            data.product.careInstructions.split('\n') :
            data.product.careInstructions) :
          [],
        productDetails: data.product.productDetails ?
          (typeof data.product.productDetails === 'string' ?
            JSON.parse(data.product.productDetails) :
            data.product.productDetails) :
          {},
        deliveryReturns: data.product.deliveryReturns ?
          (typeof data.product.deliveryReturns === 'string' ?
            JSON.parse(data.product.deliveryReturns) :
            data.product.deliveryReturns) :
          {}
      };

      setProduct(data.product);

      const lowestPriceSize = getLowestPriceSize(data.product.sizes);
      if (lowestPriceSize) {
        setSelectedSize(lowestPriceSize.size);
      }


      if (data.product.category?.id) {
        fetchRelatedProducts(data.product.category.id);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to fetch product');
      setToastMessage('Error loading product details');
      setToastType('error');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchRelatedProducts = async (categoryId: string) => {
    try {
      const response = await fetch(`/api/products?categories=${categoryId}&limit=20`);
      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      // Filter out the current product and get up to 20 related products
      const filtered = data.products
        .filter((p: Product) => p.id !== productId.split('-').pop())
        .map(product => ({
          ...product,
          price: product.sizes && product.sizes.length > 0
            ? Math.min(...product.sizes.map(s => s.price))
            : product.price,
          oldPrice: product.sizes && product.sizes.length > 0
            ? Math.max(...product.sizes.map(s => s.price))
            : product.oldPrice
        }));
      setRelatedProducts(filtered.slice(0, 20));
    } catch (error) {
      // console.error('Error fetching related products:', error);
    }
  };

  const fetchReviews = useCallback(async () => {
    try {
      // Extract actual product ID from slug
      const actualProductId = productId.includes('-') ? productId.slice(-24) : productId;

      const response = await fetch(`/api/reviews/${actualProductId}?page=${reviewPage}&limit=${REVIEWS_PER_PAGE}`);
      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error || 'Failed to fetch reviews';
        throw new Error(errorMessage);
      }

      setReviews(data.reviews);
      setReviewStats(data.stats);
      setReviewTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      // console.error('Error fetching reviews:', error);
      setToastMessage(error instanceof Error ? error.message : 'Failed to fetch reviews');
      setToastType('error');
      setShowToast(true);
    }
  }, [productId, reviewPage]);

  useEffect(() => {
    const interval = setInterval(() => {
      setViewerCount(Math.floor(Math.random() * 15) + 10);
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Record product view when product details are loaded
  useEffect(() => {
    if (product) {
      const actualProductId = typeof productId === 'string' && productId.includes('-')
        ? productId.slice(-24)
        : productId as string;
      (async () => {
        try {
          const { trackEvent } = await import('@/lib/analytics');
          trackEvent('product_view', {
            productId: actualProductId,
            categoryId: product.category?.id,
            subCategoryId: product.subCategory?.id,
          });
        } catch {}
        try {
          const g = await import('@/lib/gtag');
          const price = (product.sizes && product.sizes.length > 0
            ? Math.min(...product.sizes.map(s => s.price))
            : product.price);
          g.viewItem({
            items: [
              g.buildItem({
                productId: actualProductId,
                name: product.name,
                category: product.category?.name,
                price,
                quantity: 1,
              }),
            ],
            value: price ?? undefined,
          });
        } catch {}
      })();
    }
  }, [product, productId]);

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(event.target.files || []);
    const totalFiles = [...reviewPhotos, ...newFiles];

    if (totalFiles.length > 5) {
      setToastMessage('Maximum 5 photos allowed');
      setToastType('error');
      setShowToast(true);
      return;
    }

    setReviewPhotos(totalFiles);
    const newUrls = newFiles.map(file => URL.createObjectURL(file));
    setReviewPhotoUrls(prev => [...prev, ...newUrls]);
  };

  const handleSubmitReview = async () => {
    if (!session && !reviewGuestName.trim()) {
      setToastMessage('Please enter your name');
      setToastType('error');
      setShowToast(true);
      return;
    }

    if (reviewRating === 0) {
      setToastMessage('Please select a rating');
      setToastType('error');
      setShowToast(true);
      return;
    }

    try {
      setIsSubmittingReview(true);
      // Extract actual product ID from slug
      const actualProductId = productId.includes('-') ? productId.slice(-24) : productId;
      
      const formData = new FormData();
      formData.append('productId', actualProductId);
      formData.append('rating', reviewRating.toString());
      formData.append('text', reviewText);
      if (!session) formData.append('guestName', reviewGuestName.trim());
      reviewPhotos.forEach(photo => formData.append('photos', photo));

      const response = await fetch(`/api/reviews/${actualProductId}`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error || 'Failed to submit review';
        throw new Error(errorMessage);
      }

      setToastMessage('Review submitted successfully');
      setToastType('success');
      setShowToast(true);
      setIsReviewModalOpen(false);
      setReviewRating(0);
      setReviewText('');
      setReviewGuestName('');
      setReviewPhotos([]);
      setReviewPhotoUrls([]);
      // Newest reviews appear first, so jump back to page 1
      if (reviewPage === 1) fetchReviews();
      else setReviewPage(1);
    } catch (error) {
      // console.error('Error submitting review:', error);
      setToastMessage(error instanceof Error ? error.message : 'Failed to submit review');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  useEffect(() => {
    return () => {
      reviewPhotoUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [reviewPhotoUrls]);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/products/${productId}`);
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'Failed to fetch product');
        if (!data.product) throw new Error('Product data is missing');

        // Ensure all array properties exist before setting the product
        // Parse description to extract sections
        const parseDescription = (description?: string) => {
          const sections: {
            specifications: Specifications;
            careInstructions: string[];
            deliveryInfo: string;
            returnPolicy: string;
          } = {
            specifications: {},
            careInstructions: [],
            deliveryInfo: '',
            returnPolicy: ''
          };

          if (!description) return sections;

          // Split description into paragraphs
          const paragraphs = description.split('\n\n');

          paragraphs.forEach(paragraph => {
            if (paragraph.toLowerCase().includes('dimension') ||
              paragraph.toLowerCase().includes('weight') ||
              paragraph.toLowerCase().includes('material')) {
              const specs = paragraph.split('\n');
              specs.forEach(spec => {
                const [key, value] = spec.split(':').map(s => s.trim());
                if (key && value) {
                  sections.specifications[key.toLowerCase()] = value;
                }
              });
            } else if (paragraph.toLowerCase().includes('care') ||
              paragraph.toLowerCase().includes('wash') ||
              paragraph.toLowerCase().includes('clean')) {
              sections.careInstructions = paragraph
                .split('\n')
                .filter(line => line.trim().length > 0);
            } else if (paragraph.toLowerCase().includes('delivery') ||
              paragraph.toLowerCase().includes('shipping')) {
              sections.deliveryInfo = paragraph;
            } else if (paragraph.toLowerCase().includes('return') ||
              paragraph.toLowerCase().includes('refund')) {
              sections.returnPolicy = paragraph;
            }
          });

          return sections;
        };

        const parsedSections = parseDescription(data.product.description || undefined);
        const processedProduct = {
          ...data.product,
          images: data.product.images || [],
          colors: data.product.colors || [],
          sizes: data.product.sizes || [],
          features: data.product.features || [],
          specifications: parsedSections.specifications,
          careInstructions: parsedSections.careInstructions,
          deliveryInfo: parsedSections.deliveryInfo,
          returnPolicy: parsedSections.returnPolicy
        };

        setProduct(processedProduct);

        const lowestPriceSize = getLowestPriceSize(processedProduct.sizes);
        if (lowestPriceSize) {
          setSelectedSize(lowestPriceSize.size);
        }

        // Fetch related products when product data is available
        if (processedProduct.category?.id) {
          fetchRelatedProducts(processedProduct.category.id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      fetchProduct();
    }
  }, [productId]);

  const handleQuantityChange = (change: number) => {
    if (!selectedSize || !product) return;
    const selectedSizeData = product.sizes.find(s => s.size === selectedSize);
    if (!selectedSizeData) return;

    const newQuantity = quantity + change;
    if (change > 0 && newQuantity > selectedSizeData.stock) {
      setToastMessage(`Cannot add more items - only ${selectedSizeData.stock} available in size ${selectedSize}`);
      setToastType('error');
      setShowToast(true);
      return;
    } else if (change < 0 && newQuantity < 1) {
      setToastMessage('Quantity cannot be less than 1');
      setToastType('error');
      setShowToast(true);
      return;
    }
    setQuantity(Math.max(1, newQuantity));
  };

  if (loading) {
    return (
      <Layout showMobileNav>
        <div className="min-h-screen flex items-center justify-center">
          {/* <Loader2 className="w-8 h-8 animate-spin" /> */}
          <Preloader />
        </div>
      </Layout>
    );
  }

  if (error || !product) {
    return (
      <Layout showMobileNav>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">Error</h2>
            <p className="text-gray-600">{error || 'Product not found'}</p>
          </div>
        </div>
      </Layout>
    );
  }

  const handleAddToCart = async () => {
    if (!product) return;

    if (product.sizes && product.sizes.length > 0 && !selectedSize) {
      setToastMessage('Please select a size');
      setToastType('error');
      setShowToast(true);
      return;
    }

    const selectedSizeData = product.sizes?.find(s => s.size === selectedSize);
    const currentCartItem = cartItems.find(item =>
      item.productId === product.id && item.size === selectedSize
    );
    const currentQuantity = currentCartItem?.quantity || 0;
    const totalQuantity = currentQuantity + quantity;

    if (selectedSizeData && totalQuantity > selectedSizeData.stock) {
      setToastMessage(`Cannot add ${quantity} more items - only ${selectedSizeData.stock - currentQuantity} available in size ${selectedSize}`);
      setToastType('error');
      setShowToast(true);
      return;
    }

    try {
      await addToCart({
        id: `${product.id}-${selectedSize}`,
        productId: product.id,
        name: product.name,
        price: selectedSizeData?.price || product.price,
        image: product.images[0],
        size: selectedSize,
        quantity: quantity,
        codEligible: product.codEligible ?? true
      });
      router.push('/cart');
    } catch (error) {
      setToastMessage('Failed to add item to cart');
      setToastType('error');
      setShowToast(true);
    }
  };



  // Sticky bar: open the size picker modal instead of buying straight away
  const openSizeModal = () => {
    if (!product) return;
    if (!product.sizes || product.sizes.length === 0) {
      handleBuyNow();
      return;
    }
    const current = product.sizes.find(s => s.size === selectedSize && s.stock > 0);
    const firstInStock = product.sizes.find(s => s.stock > 0);
    setModalSize(current?.size ?? firstInStock?.size ?? '');
    setIsSizeModalOpen(true);
  };

  const confirmSizeAndBuy = async () => {
    if (!modalSize) {
      setToastMessage('Please select a size');
      setToastType('error');
      setShowToast(true);
      return;
    }
    setSelectedSize(modalSize);
    setIsRedirecting(true);
    const ok = await handleBuyNow(modalSize);
    // On success keep the spinner showing until the checkout page takes over
    if (!ok) setIsRedirecting(false);
  };

  const handleBuyNow = async (sizeOverride?: string): Promise<boolean> => {
    if (!product) return false;
    const buySize = sizeOverride ?? selectedSize;
    if (product.sizes && product.sizes.length > 0 && !buySize) {
      setToastMessage('Please select a size');
      setToastType('error');
      setShowToast(true);
      return false;
    }

    const sizeInfo = product.sizes?.find(s => s.size === buySize);
    if (sizeInfo && sizeInfo.stock <= 0) {
      setToastMessage(`Sorry, size ${buySize} is out of stock`);
      setToastType('error');
      setShowToast(true);
      return false;
    }

    try {
      await addToCart({
        id: `${product.id}-${buySize}`,
        productId: product.id,
        name: product.name,
        price: sizeInfo?.price || product.price,
        image: product.images[0],
        size: buySize,
        quantity: 1,
        codEligible: product.codEligible ?? true
      });

      if (session?.user) {
        router.push('/checkout');
      } else {
        router.push('/guest-checkout');
      }
      return true;
    } catch (error) {
      setToastMessage('Failed to process your request');
      setToastType('error');
      setShowToast(true);
      return false;
    }
  };

return (
    <Layout showMobileNav>
      <Toast
        message={toastMessage}
        type={toastType}
        show={showToast}
        onClose={() => setShowToast(false)}
        duration={2000}
      />
      <ImageModal
        isOpen={isImageModalOpen}
        onClose={() => {
          setIsImageModalOpen(false);
          setCurrentImageUrl('');
        }}
        imageUrl={currentImageUrl || product.images[currentImageIndex]}
        alt={product.name}
      />

      {/* Product Hero Section */}
      <div className="relative min-h-screen bg-white">
        {/* Warm off-white background gradient */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(160deg, #fdfcfa 0%, #ffffff 50%, #faf9f7 100%)' }}></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
            {/* Left: Image Gallery */}
            <div className="space-y-5">
                  {/* Main Image */}
                  <div className="relative group">
                    <div className="aspect-square rounded-2xl overflow-hidden bg-gray-50 shadow-xl ring-1 ring-black/[0.06]">
                      <div className="relative w-full h-full">
                        <img
                          src={product.images[currentImageIndex]}
                          alt={product.name}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 cursor-pointer"
                          onClick={() => setIsImageModalOpen(true)}
                        />
                       
      {/* Gradient Overlay on Hover */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                       
      {/* Zoom Button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsImageModalOpen(true);
        }}
        className="absolute top-6 right-6 bg-white/95 backdrop-blur-md p-3.5 rounded-full shadow-xl opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300 hover:scale-110 hover:bg-white z-10"
      >
        <ZoomIn className="w-5 h-5 text-gray-900" />
      </button>

                    {/* Limited Deal Badge */}
                    {product.isLimitted && (
                      <div className="absolute top-6 left-6 animate-bounce-slow">
                        <div className="relative">
                          <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-pink-600 rounded-full blur-md opacity-75 animate-pulse"></div>
                          <div className="relative bg-gradient-to-r from-red-500 to-pink-600 text-white px-5 py-2.5 rounded-full text-sm font-bold shadow-2xl flex items-center space-x-2">
                            <svg className="w-4 h-4 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                            </svg>
                            <span>Limited Deal</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Navigation Arrows */}
                    {currentImageIndex > 0 && (
                      <button
                        onClick={(e) => {e.stopPropagation();
                          setCurrentImageIndex(prev => prev - 1);
                        }}
                        className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-md p-3 rounded-full shadow-xl hover:bg-white transition-all duration-300 hover:scale-110"
                      >
                        <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                    )}
                    {currentImageIndex < product.images.length - 1 && (
                      <button
                        onClick={(e) => {e.stopPropagation();
                          setCurrentImageIndex(prev => prev + 1)}}
                        className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-md p-3 rounded-full shadow-xl hover:bg-white transition-all duration-300 hover:scale-110"
                      >
                        <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                {/* Thumbnail Navigation */}
                {product.images.length > 1 && (
                  <div className="mt-6">
                    {/* Mobile: Horizontal scroll */}
                    <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide lg:hidden">
                      {product.images.map((image, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentImageIndex(index)}
                          className={`relative flex-shrink-0 w-24 h-24 rounded-2xl overflow-hidden transition-all duration-300 ${
                            currentImageIndex === index
                              ? 'ring-4 ring-gray-900 shadow-xl scale-110'
                              : 'ring-2 ring-gray-200 hover:ring-gray-400 opacity-60 hover:opacity-100 hover:scale-105'
                          }`}
                        >
                          <img src={image} alt={`View ${index + 1}`} className="w-full h-full object-cover" />
                          {currentImageIndex === index && (
                            <div className="absolute inset-0 bg-gradient-to-t from-gray-900/20 to-transparent"></div>
                          )}
                        </button>
                      ))}
                    </div>
                    
                    {/* Desktop: Grid */}
                    <div className="hidden lg:grid grid-cols-2 gap-4">
                      {product.images.map((image, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentImageIndex(index)}
                          className={`relative w-full aspect-square rounded-2xl overflow-hidden transition-all duration-300 ${
                            currentImageIndex === index
                              ? 'ring-4 ring-gray-900 shadow-xl scale-105'
                              : 'ring-2 ring-gray-200 hover:ring-gray-400 opacity-60 hover:opacity-100 hover:scale-105'
                          }`}
                        >
                          <img src={image} alt={`View ${index + 1}`} className="w-full h-full object-cover" />
                          {currentImageIndex === index && (
                            <div className="absolute inset-0 bg-gradient-to-t from-gray-900/20 to-transparent"></div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Product Info */}
            <div className="space-y-6">
              {/* Product Title & Rating */}
              <div className="space-y-4">
                {/* Category breadcrumb */}
                <div className="flex items-center gap-2 text-xs font-medium text-gray-400 uppercase tracking-widest">
                  <span>{product.category?.name}</span>
                  {product.subCategory && (
                    <>
                      <span>›</span>
                      <span>{product.subCategory.name}</span>
                    </>
                  )}
                </div>

                <div>
                  <h1 className="text-2xl lg:text-3xl xl:text-4xl font-bold text-gray-950 leading-tight tracking-tight break-words">
                    {product.name}
                  </h1>
                </div>

                {/* Rating & Reviews */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const difference = displayRating - star;
                      return (
                        <div key={star} className="relative">
                          <svg className="h-5 w-5 text-gray-200" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          {difference >= 0 && (
                            <svg className="absolute inset-0 h-5 w-5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                          )}
                          {difference > -1 && difference < 0 && (
                            <div className="absolute inset-0 overflow-hidden" style={{ width: `${(difference + 1) * 100}%` }}>
                              <svg className="h-5 w-5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <span className="text-sm text-gray-600">
                    <span className="font-bold text-gray-900">{displayRating.toFixed(1)}</span>
                    <span className="text-gray-400 ml-1">({displayReviewCount} reviews)</span>
                  </span>
                </div>

                {/* Live Viewers */}
                <div className="inline-flex items-center gap-2 bg-gray-50 border border-gray-100 px-4 py-2 rounded-full">
                  <AnimatedEye size={16} blinkInterval={3000} />
                  <span className="text-xs font-semibold text-gray-700">
                    {viewerCount} people viewing right now
                  </span>
                </div>
              </div>

              {/* Price Section - Elegant redesign */}
              <div className="rounded-2xl border border-gray-100 bg-gray-50 p-6 shadow-sm">
                <div className="flex items-baseline gap-3 mb-2">
                  {selectedSize ? (
                    <>
                      <span className="text-4xl font-bold text-gray-950">
                        ₹{product.sizes.find(s => s.size === selectedSize)?.price.toLocaleString('en-IN')}
                      </span>
                      {product.sizes.find(s => s.size === selectedSize)?.oldPrice && (
                        <>
                          <span className="text-xl text-gray-400 line-through font-medium">
                            ₹{product.sizes.find(s => s.size === selectedSize)?.oldPrice?.toLocaleString('en-IN')}
                          </span>
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-black text-white shadow-sm" style={{ background: 'linear-gradient(135deg, #16a34a, #15803d)' }}>
                            {Math.round(
                              ((product.sizes.find(s => s.size === selectedSize)?.oldPrice! -
                                product.sizes.find(s => s.size === selectedSize)?.price!) /
                                product.sizes.find(s => s.size === selectedSize)?.oldPrice!) * 100
                            )}% OFF
                          </span>
                        </>
                      )}
                    </>
                  ) : (
                    <span className="text-lg text-gray-400 font-medium">Select a size to see price</span>
                  )}
                </div>
                {selectedSize && product.sizes.find(s => s.size === selectedSize)?.oldPrice && (
                  <p className="text-green-700 text-sm font-semibold">
                    You save ₹{(product.sizes.find(s => s.size === selectedSize)?.oldPrice! -
                      product.sizes.find(s => s.size === selectedSize)?.price!).toLocaleString('en-IN')} on this order
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-400">Inclusive of all taxes</p>

                {/* Deal Timer */}
                {selectedSize && product.sizes.find(s => s.size === selectedSize)?.isLimitedTimeDeal &&
                 product.sizes.find(s => s.size === selectedSize)?.dealEndTime && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-red-500 animate-pulse flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm font-semibold text-red-600">Deal ends in:</span>
                      <CountdownTimer
                        endTime={new Date(product.sizes.find(s => s.size === selectedSize)?.dealEndTime || '')}
                        onExpire={() => fetchProduct()}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* LIMITED TIME Offer Banner */}
              <div className="space-y-5">
                {selectedSize && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #c9a96e, #e8d5b0)' }}>
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5 5a3 3 0 015-2.236A3 3 0 0114.83 6H16a2 2 0 110 4h-5V9a1 1 0 10-2 0v1H4a2 2 0 110-4h1.17C5.06 5.687 5 5.35 5 5zm4 1V5a1 1 0 10-1 1h1zm3 0a1 1 0 10-1-1v1h1z" clipRule="evenodd" /><path d="M9 11H3v5a2 2 0 002 2h4v-7zM11 18h4a2 2 0 002-2v-5h-6v7z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-widest text-amber-800 mb-0.5">Limited Time Offer</p>
                      <p className="text-sm font-bold text-gray-900">
                        Save ₹{Math.round(
                          (() => {
                            const price = product.sizes.find(s => s.size === selectedSize)?.price || 0;
                            return price * 0.10;
                          })()
                        ).toLocaleString('en-IN')} more at checkout!
                      </p>
                    </div>
                  </div>
                )}

                {/* Size Selector */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-widest">Select Size</h3>
                    <button className="text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors underline underline-offset-2">Size Guide</button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                    {product.sizes && product.sizes.map((size) => (
                      <button
                        key={size.id}
                        onClick={() => setSelectedSize(size.size)}
                        disabled={size.stock === 0}
                        className={`relative py-3.5 px-2 rounded-xl font-semibold text-sm transition-all duration-200 ${
                          selectedSize === size.size
                            ? 'bg-gray-950 text-white shadow-lg ring-2 ring-gray-950 ring-offset-2'
                            : size.stock === 0
                            ? 'bg-gray-50 text-gray-300 cursor-not-allowed border border-gray-100'
                            : 'bg-white text-gray-800 border border-gray-200 hover:border-gray-800 hover:shadow-md'
                        }`}
                      >
                        <div className="text-center">
                          <div>{size.size}</div>
                          {size.stock > 0 && size.stock <= 5 && selectedSize !== size.size && (
                            <div className="text-[10px] text-orange-500 font-medium mt-0.5">Only {size.stock} left</div>
                          )}
                          {size.stock === 0 && (
                            <div className="text-[10px] mt-0.5 text-gray-300">Sold out</div>
                          )}
                        </div>
                        {selectedSize === size.size && (
                          <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-gray-950 rounded-full flex items-center justify-center shadow">
                            <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </div>
                        )}
                        {/* Strikethrough for out of stock */}
                        {size.stock === 0 && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="w-full h-[1px] bg-gray-200 rotate-45 transform"></div>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quantity & Stock Status */}
              <div className="flex items-end gap-5">
                {/* Quantity */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Quantity</h3>
                  <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
                    <button
                      onClick={() => handleQuantityChange(-1)}
                      className="w-11 h-11 flex items-center justify-center font-bold text-lg text-gray-700 hover:bg-gray-900 hover:text-white transition-all duration-200"
                    >
                      −
                    </button>
                    <span className="w-12 text-center text-base font-bold text-gray-900 border-x border-gray-200">{quantity}</span>
                    <button
                      onClick={() => handleQuantityChange(1)}
                      className="w-11 h-11 flex items-center justify-center font-bold text-lg text-gray-700 hover:bg-gray-900 hover:text-white transition-all duration-200"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Availability */}
                <div className="space-y-2 flex-1">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Availability</h3>
                  <div className="flex items-center h-11">
                    {selectedSize ? (
                      product.sizes.find(s => s.size === selectedSize)?.stock === 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-red-50 text-red-700 border border-red-100">
                          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                          </svg>
                          Out of Stock
                        </span>
                      ) : product.sizes.find(s => s.size === selectedSize)?.stock <= 10 ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-orange-50 text-orange-700 border border-orange-100">
                          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          Only {product.sizes.find(s => s.size === selectedSize)?.stock} left!
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-green-50 text-green-700 border border-green-100">
                          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          In Stock
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-gray-50 text-gray-500 border border-gray-100">
                        Select a size
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Weekly Sales */}
              {product.weeklySales > 0 && (
                <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3">
                  <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-sm text-gray-700">
                    <span className="font-bold text-red-600">{product.weeklySales} units</span> sold this week — trending now
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3">
                {/* Add to Cart - Primary CTA */}
                <button
                  onClick={handleAddToCart}
                  disabled={
                    (product.sizes && product.sizes.length > 0 && !selectedSize) ||
                    (selectedSize && product.sizes?.find(s => s.size === selectedSize)?.stock === 0)
                  }
                  className={`group relative w-full overflow-hidden rounded-xl transition-all duration-200 ${
                    (product.sizes && product.sizes.length > 0 && !selectedSize) ||
                    (selectedSize && product.sizes?.find(s => s.size === selectedSize)?.stock === 0)
                      ? 'bg-gray-200 cursor-not-allowed'
                      : 'bg-gray-950 hover:bg-gray-800 shadow-lg hover:shadow-xl active:scale-[0.99]'
                  }`}
                >
                  {/* Shimmer */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/8 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
                  <span className="relative flex items-center justify-center gap-2.5 py-4.5 py-[18px] text-white font-bold text-base">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <span>
                      {selectedSize && product.sizes?.find(s => s.size === selectedSize)?.stock === 0
                        ? 'Out of Stock'
                        : (product.sizes && product.sizes.length > 0 && !selectedSize)
                        ? 'Select a Size First'
                        : 'Add to Cart'}
                    </span>
                  </span>
                </button>

                {/* Secondary Buttons Row */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Buy Now */}
                  <button
                    onClick={() => handleBuyNow()}
                    disabled={
                      (product.sizes && product.sizes.length > 0 && !selectedSize) ||
                      (selectedSize && product.sizes?.find(s => s.size === selectedSize)?.stock === 0)
                    }
                    className={`group relative overflow-hidden rounded-xl border transition-all duration-200 ${
                      (product.sizes && product.sizes.length > 0 && !selectedSize) ||
                      (selectedSize && product.sizes?.find(s => s.size === selectedSize)?.stock === 0)
                        ? 'border-gray-200 text-gray-300 cursor-not-allowed bg-gray-50'
                        : 'border-gray-900 bg-white text-gray-900 hover:bg-gray-950 hover:text-white shadow-sm hover:shadow-md active:scale-[0.99]'
                    }`}
                  >
                    <span className="relative flex items-center justify-center gap-2 py-3.5 font-bold text-sm">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Buy Now
                    </span>
                  </button>

                  {/* Share */}
                  <button
                    onClick={async () => {
                      try {
                        if (navigator.share) {
                          await navigator.share({
                            title: product?.name || 'Product',
                            text: product?.description || '',
                            url: window.location.href
                          });
                        } else {
                          await navigator.clipboard.writeText(window.location.href);
                          setToastMessage('Link copied to clipboard!');
                          setToastType('success');
                          setShowToast(true);
                        }
                      } catch (error) {
                        setToastMessage('Failed to share');
                        setToastType('error');
                        setShowToast(true);
                      }
                    }}
                    className="group relative overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900 transition-all duration-200 shadow-sm"
                  >
                    <span className="relative flex items-center justify-center gap-2 py-3.5 font-semibold text-sm">
                      <Share2 className="w-4 h-4" />
                      Share
                    </span>
                  </button>
                </div>

                {/* Trust badges row */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[
                    { icon: '🚚', text: 'Fast Delivery' },
                    { icon: '🔄', text: 'Easy Returns' },
                    { icon: '🔒', text: 'Safe Payment' },
                  ].map((b, i) => (
                    <div key={i} className="flex flex-col items-center gap-1 py-2 rounded-lg bg-gray-50 border border-gray-100">
                      <span className="text-base">{b.icon}</span>
                      <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">{b.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Trust Badges Section */}
        {/* <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 rounded-3xl blur-3xl"></div>
            <div className="relative bg-white/80 backdrop-blur-xl rounded-3xl p-6 md:p-8 shadow-2xl border border-gray-100">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
                {[
                  { icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z', title: 'Secure Payment', desc: '100% safe checkout', gradient: 'from-blue-500 to-cyan-500' },
                  { icon: 'M13 10V3L4 14h7v7l9-11h-7z', title: 'Fast Delivery', desc: '2-3 business days', gradient: 'from-green-500 to-emerald-500' },
                  { icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z', title: 'Easy Payment', desc: 'UPI, Cards & More', gradient: 'from-purple-500 to-pink-500' },
                  { icon: 'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z', title: 'Quality Assured', desc: 'Premium quality', gradient: 'from-amber-500 to-orange-500' },
                  { icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z', title: 'Trustworthy Brand', desc: 'Verified & certified', gradient: 'from-indigo-500 to-blue-500' },
                  { icon: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z', title: '24/7 Support', desc: 'Always here for you', gradient: 'from-rose-500 to-pink-500' }
                ].map((feature, idx) => (
                  <div key={idx} className="group relative overflow-hidden bg-gradient-to-br from-white to-gray-50 rounded-2xl p-4 md:p-6 hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 cursor-pointer border border-gray-100">
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                      <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-5`}></div>
                    </div>
                    <div className="relative flex flex-col items-center text-center">
                      <div className={`inline-flex p-3.5 md:p-4 rounded-xl md:rounded-2xl bg-gradient-to-br ${feature.gradient} shadow-lg mb-3 md:mb-4 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500`}>
                        <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={feature.icon} />
                        </svg>
                      </div>
                      <h3 className="font-bold text-gray-900 mb-1 text-sm md:text-lg leading-tight">{feature.title}</h3>
                      <p className="text-xs md:text-sm text-gray-600 leading-snug">{feature.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div> */}

        {/* Limited Time Offers Section */}
        {/* <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200">
            <div className="flex items-center space-x-2 mb-6">
              <span className="text-2xl">🔥</span>
              <h3 className="text-lg font-bold text-gray-900">Limited Time Offers</h3>
            </div>

            <div className="space-y-4 mb-4">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 mt-1">
                </div>
                <div>
                  <p className="font-semibold text-gray-900">💳 15% Extra OFF on Prepaid Orders</p>
                  <p className="text-sm text-gray-500">Save more when you pay online</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 mt-1">
                </div>
                <div>
                  <p className="font-semibold text-gray-900">🛒 Use Coupon - WELCOME5 & get Extra 5% OFF. </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="flex items-center space-x-3">
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-gray-900 font-medium">Estimated delivery: 3-4 days</p>
            </div>
            <div className="flex items-center space-x-3">
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <p className="text-gray-900 font-medium">Free return within 7 days of purchase.</p>
            </div>
          </div>
        </div> */}

        {/* Product Details Accordion */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 mb-16">
          {/* Section divider */}
          <div className="mb-8 flex items-center gap-4">
            <div className="h-[1px] flex-1" style={{ background: 'linear-gradient(90deg, transparent, #e5e7eb)' }}></div>
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Product Information</span>
            <div className="h-[1px] flex-1" style={{ background: 'linear-gradient(90deg, #e5e7eb, transparent)' }}></div>
          </div>

          <div className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
            {[
              { id: 'description', title: 'Description', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
              { id: 'details', title: 'Product Details', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01' },
              { id: 'features', title: 'Unique Features', icon: 'M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z' },
              { id: 'care', title: 'Care Instructions', icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' },
              { id: 'delivery', title: 'Delivery & Returns', icon: 'M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4' }
            ].map((section) => (
              <div key={section.id}>
                <button
                  onClick={() => setActiveSection(activeSection === section.id ? '' : section.id)}
                  className="w-full bg-white hover:bg-gray-50/70 transition-colors duration-200"
                >
                  <div className="flex items-center justify-between px-6 py-4">
                    <div className="flex items-center gap-3.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${activeSection === section.id ? 'bg-gray-950' : 'bg-gray-100'}`}>
                        <svg className={`w-4 h-4 transition-colors duration-200 ${activeSection === section.id ? 'text-white' : 'text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={section.icon} />
                        </svg>
                      </div>
                      <h3 className="text-base font-semibold text-gray-900">{section.title}</h3>
                    </div>
                    <svg
                      className={`w-5 h-5 text-gray-400 transform transition-transform duration-300 ${
                        activeSection === section.id ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>
                {activeSection === section.id && (
                  <div className="bg-gray-50/50 border-t border-gray-100 px-6 py-5">
                    <ul className="space-y-3">
                      {section.id === 'description' && (
                        <li className="text-gray-600 leading-relaxed text-sm sm:text-base">
                          {selectedSize && product.sizes.find(s => s.size === selectedSize)?.description || product.description}
                        </li>
                      )}
                      {section.id === 'details' && (
                        selectedSize && product.sizes.find(s => s.size === selectedSize)?.productDetails ? (
                          typeof product.sizes.find(s => s.size === selectedSize)?.productDetails === 'string' ? (
                            product.sizes.find(s => s.size === selectedSize)?.productDetails?.split('\n').map((feature, index) => (
                              <li key={index} className="flex items-start space-x-3 text-gray-700">
                                <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-1" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                <span className="text-base">{feature}</span>
                              </li>
                            ))
                          ) : (
                            <li className="text-gray-600 italic">No details available</li>
                          )
                        ) : (
                          <li className="text-gray-600 italic">Select a size to see product details</li>
                        )
                      )}
                      {section.id === 'features' && (
                        selectedSize && product.sizes.find(s => s.size === selectedSize)?.uniqueFeatures ? (
                          typeof product.sizes.find(s => s.size === selectedSize)?.uniqueFeatures === 'string' ? (
                            product.sizes.find(s => s.size === selectedSize)?.uniqueFeatures?.split('\n').map((feature, index) => (
                              <li key={index} className="flex items-start space-x-3 text-gray-700">
                                <svg className="w-5 h-5 text-purple-600 flex-shrink-0 mt-1" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                </svg>
                                <span className="text-base">{feature}</span>
                              </li>
                            ))
                          ) : (
                            <li className="text-gray-600 italic">No unique features available</li>
                          )
                        ) : (
                          <li className="text-gray-600 italic">Select a size to see unique features</li>
                        )
                      )}
                      {section.id === 'care' && (
                        selectedSize && product.sizes.find(s => s.size === selectedSize)?.careInstructions ? (
                          typeof product.sizes.find(s => s.size === selectedSize)?.careInstructions === 'string' ? (
                            product.sizes.find(s => s.size === selectedSize)?.careInstructions?.split('\n').map((instruction, index) => (
                              <li key={index} className="flex items-start space-x-3 text-gray-700">
                                <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                                <span className="text-base">{instruction}</span>
                              </li>
                            ))
                          ) : (
                            <li className="text-gray-600 italic">No care instructions available</li>
                          )
                        ) : (
                          <li className="text-gray-600 italic">Select a size to see care instructions</li>
                        )
                      )}
                      {section.id === 'delivery' && (
                        selectedSize && product.sizes.find(s => s.size === selectedSize)?.deliveryReturns ? (
                          typeof product.sizes.find(s => s.size === selectedSize)?.deliveryReturns === 'string' ? (
                            product.sizes.find(s => s.size === selectedSize)?.deliveryReturns?.split('\n').map((deliveryReturn, index) => (
                              <li key={index} className="flex items-start space-x-3 text-gray-700">
                                <svg className="w-5 h-5 text-orange-600 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                <span className="text-base">{deliveryReturn}</span>
                              </li>
                            ))
                          ) : (
                            <li className="text-gray-600 italic">No delivery information available</li>
                          )
                        ) : (
                          <li className="text-gray-600 italic">Select a size to see delivery & returns</li>
                        )
                      )}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>


        {/* Reviews Section */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
          <div className="relative">
            <div className="relative bg-white rounded-2xl p-4 md:p-8 shadow-sm border border-gray-100">
              {/* Reviews header */}
              <div className="mb-8 flex items-center gap-3">
                <div className="w-1 h-7 rounded-full" style={{ background: 'linear-gradient(180deg, #c9a96e, #e8d5b0)' }}></div>
                <h2 className="text-2xl font-bold text-gray-950 tracking-tight">Customer Reviews</h2>
              </div>

              {/* Review Summary */}
              <div className="flex flex-col md:flex-row items-start gap-8 mb-12">
                <div className="flex-shrink-0 text-center bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl p-8 shadow-lg">
                  <div className="text-6xl font-bold bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent mb-3">
                    {displayRating.toFixed(1)}
                  </div>
                  <div className="flex items-center justify-center mb-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <svg
                        key={star}
                        className={`h-6 w-6 ${star <= Math.round(displayRating) ? 'text-yellow-400' : 'text-gray-300'}`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <div className="text-sm text-gray-600 font-medium">Based on {displayReviewCount} reviews</div>
                </div>

                {/* Rating Distribution */}
                <div className="flex-grow space-y-3">
                  {[5, 4, 3, 2, 1].map((rating) => {
                  const dist = generateRatingDistribution(displayRating, displayReviewCount);
                  const pct = dist[rating as keyof typeof dist] || 0;

                  return (
                    <div key={rating} className="flex items-center">
                      <div className="w-16 text-sm font-semibold text-gray-700">{rating} stars</div>
                      <div className="flex-grow mx-4 h-3 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full transition-all duration-1000"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="w-16 text-sm text-gray-600 text-right font-medium">
                        {`${Math.round(pct)}%`}
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>

              {/* Write Review Button */}
              <button
                onClick={() => setIsReviewModalOpen(true)}
                className="group relative overflow-hidden mb-8 bg-gray-950 text-white px-6 py-3.5 rounded-xl font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-200 hover:bg-gray-800 active:scale-[0.99]"
              >
                <span className="relative flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span>Write a Review</span>
                </span>
              </button>

              {/* Review List */}
              <div className="space-y-6">
                {reviews.map((review) => (
                  <div key={review.id} className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          {[...Array(5)].map((_, i) => (
                            <svg
                              key={i}
                              className={`h-5 w-5 ${i < review.rating ? 'text-yellow-400' : 'text-gray-300'}`}
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                          ))}
                        </div>
                        <p className="text-gray-900 font-medium mb-2">{review.text}</p>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                          <span className="font-semibold">{review.userName}</span>
                          {review.isVerified && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                              Verified Purchase
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {review.adminNotes && (
                      <div className="mb-4 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl border-l-4 border-yellow-500">
                        <div className="flex items-start space-x-2">
                          <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                          <div>
                            <p className="font-semibold text-yellow-900 text-sm mb-1">Response from Store</p>
                            <p className="text-sm text-yellow-800">{review.adminNotes}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {review.media && review.media.length > 0 && (
                      <div className="flex gap-3 overflow-x-auto pb-2">
                        {review.media.map((media, index) => (
                          <button
                            key={media.id}
                            onClick={() => {
                              setCurrentImageIndex(0);
                              setIsImageModalOpen(true);
                              setCurrentImageUrl(media.url);
                            }}
                            className="relative flex-shrink-0 w-24 h-24 rounded-xl overflow-hidden hover:ring-4 hover:ring-gray-900/20 transition-all duration-300 hover:scale-110 group"
                          >
                            <img src={media.url} alt={`Review ${index + 1}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                              <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Review Pagination */}
              {reviewTotalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2 flex-wrap">
                  <button
                    onClick={() => setReviewPage(p => Math.max(1, p - 1))}
                    disabled={reviewPage === 1}
                    className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  {Array.from({ length: reviewTotalPages }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === reviewTotalPages || Math.abs(p - reviewPage) <= 1)
                    .map((p, idx, arr) => (
                      <React.Fragment key={p}>
                        {idx > 0 && p - arr[idx - 1] > 1 && (
                          <span className="px-1 text-gray-400">…</span>
                        )}
                        <button
                          onClick={() => setReviewPage(p)}
                          className={`w-10 h-10 rounded-lg text-sm font-medium ${
                            p === reviewPage
                              ? 'bg-gray-950 text-white'
                              : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    ))}
                  <button
                    onClick={() => setReviewPage(p => Math.min(reviewTotalPages, p + 1))}
                    disabled={reviewPage === reviewTotalPages}
                    className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Review Modal */}
        {isReviewModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
              <div
                className="fixed inset-0 transition-opacity bg-black bg-opacity-60 backdrop-blur-sm"
                onClick={() => setIsReviewModalOpen(false)}
              />

              <div className="inline-block align-bottom bg-white rounded-3xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                <div className="bg-gradient-to-br from-white to-gray-50 px-6 pt-6 pb-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-bold text-gray-900">Write Your Review</h3>
                    <button
                      onClick={() => setIsReviewModalOpen(false)}
                      className="text-gray-400 hover:text-gray-900 transition-colors hover:rotate-90 duration-300"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>

                  <div className="space-y-6">
                    {/* Guest Name */}
                    {!session && (
                      <div>
                        <label className="block text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide">
                          Your Name
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          className="w-full px-4 py-3 text-gray-900 bg-white border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-gray-900/10 focus:border-gray-900 transition-all duration-300"
                          placeholder="Enter your name"
                          value={reviewGuestName}
                          onChange={(e) => setReviewGuestName(e.target.value)}
                        />
                      </div>
                    )}

                    {/* Rating */}
                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide">
                        Your Rating
                      </label>
                      <div className="flex items-center space-x-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            className="focus:outline-none transition-all duration-300 hover:scale-125"
                          >
                            <svg
                              className={`h-10 w-10 transition-colors duration-300 ${
                                star <= reviewRating ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-200'
                              }`}
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Review Text */}
                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide">
                        Your Review
                      </label>
                      <textarea
                        rows={4}
                        className="w-full px-4 py-3 text-gray-900 bg-white border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-gray-900/10 focus:border-gray-900 transition-all duration-300 resize-none"
                        placeholder="Share your experience with this product..."
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                      />
                    </div>

                    {/* Photo Upload */}
                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide">
                        Add Photos (Optional)
                      </label>
                      <div className="flex items-center space-x-3 overflow-x-auto pb-2">
                        {reviewPhotos.map((photo, index) => (
                          <div key={index} className="relative flex-shrink-0 w-24 h-24 rounded-xl overflow-hidden group">
                            <img
                              src={URL.createObjectURL(photo)}
                              alt={`Review ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              onClick={() => handleRemovePhoto(index)}
                              className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 shadow-lg transition-all duration-300 hover:scale-110"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                        {reviewPhotos.length < 5 && (
                          <label className="flex-shrink-0 w-24 h-24 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-gray-900 hover:bg-gray-50 transition-all duration-300 group">
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handlePhotoUpload}
                            />
                            <Plus className="h-8 w-8 text-gray-400 group-hover:text-gray-900 transition-colors" />
                            <span className="text-xs text-gray-500 mt-1">Add Photo</span>
                          </label>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-gray-500">Upload up to 5 photos (JPG, PNG)</p>
                    </div>

                    {/* Submit Buttons */}
                    <div className="flex space-x-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setIsReviewModalOpen(false)}
                        className="flex-1 px-6 py-3 border-2 border-gray-200 rounded-xl text-gray-900 font-bold hover:border-gray-900 hover:bg-gray-50 transition-all duration-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitReview}
                        disabled={isSubmittingReview}
                        className="flex-1 px-6 py-3 bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-xl font-bold hover:shadow-xl transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                      >
                        {isSubmittingReview ? (
                          <span className="flex items-center justify-center space-x-2">
                            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span>Submitting...</span>
                          </span>
                        ) : (
                          'Submit Review'
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
            <div className="mb-7 flex items-center gap-3">
              <div className="w-1 h-7 rounded-full flex-shrink-0" style={{ background: 'linear-gradient(180deg, #c9a96e, #e8d5b0)' }}></div>
              <div>
                <h2 className="text-2xl font-bold text-gray-950 tracking-tight">You May Also Like</h2>
                <p className="text-sm text-gray-500 mt-0.5">Explore more from this collection</p>
              </div>
            </div>
            
            <div className="relative group">
              {/* Left Arrow */}
              <button
                onClick={() => {
                  if (relatedProductsRef.current) {
                    relatedProductsRef.current.scrollBy({ left: -300, behavior: 'smooth' });
                  }
                }}
                className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white/95 backdrop-blur-md p-3 rounded-full shadow-xl hover:bg-white transition-all duration-300 hover:scale-110"
              >
                <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              {/* Right Arrow */}
              <button
                onClick={() => {
                  if (relatedProductsRef.current) {
                    relatedProductsRef.current.scrollBy({ left: 300, behavior: 'smooth' });
                  }
                }}
                className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white/95 backdrop-blur-md p-3 rounded-full shadow-xl hover:bg-white transition-all duration-300 hover:scale-110"
              >
                <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>

              <div 
                ref={relatedProductsRef}
                className="flex overflow-x-auto gap-4 sm:gap-6 pb-6 snap-x snap-mandatory scrollbar-hide scroll-smooth"
              >
                {relatedProducts.map((relatedProduct) => (
                  <div key={relatedProduct.id} className="flex-none w-[200px] sm:w-[240px] lg:w-[280px] snap-start">
                    <ProductCard
                      viewMode="grid"
                      fullWidth= "false"
                      product={{
                        id: relatedProduct.id,
                        name: relatedProduct.name,
                        price: relatedProduct.price,
                        oldPrice: relatedProduct.oldPrice,
                        images: relatedProduct.images,
                        category: relatedProduct.category,
                        description: relatedProduct.description || "",
                        stock: relatedProduct.stock || 0,
                        sizes: relatedProduct.sizes || [],
                        rating: relatedProduct.rating,
                        reviewCount: relatedProduct.reviewCount,
                        codEligible: relatedProduct.codEligible ?? true
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Spacer so the sticky bar never covers the bottom of the page */}
      <div className="h-24" aria-hidden="true"></div>

      {/* Sticky Buy Now Bar */}
      {(() => {
        const stickySizeData = product.sizes?.find(s => s.size === selectedSize);
        const stickyPrice = stickySizeData?.price ?? product.sizes?.[0]?.price ?? product.price;
        const allSoldOut = product.sizes && product.sizes.length > 0 && product.sizes.every(s => s.stock <= 0);
        return (
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
            <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
              <div className="flex-shrink-0 text-xl font-bold text-gray-900">
                ₹{stickyPrice?.toLocaleString('en-IN')}
              </div>
              <button
                onClick={openSizeModal}
                disabled={!!allSoldOut}
                className={`group relative flex-1 overflow-hidden rounded-xl transition-all duration-200 ${
                  allSoldOut
                    ? 'bg-gray-200 cursor-not-allowed'
                    : 'bg-gray-950 hover:bg-gray-800 shadow-lg hover:shadow-xl active:scale-[0.99]'
                }`}
              >
                <span className="relative flex items-center justify-center py-3.5 text-white font-bold text-base">
                  {allSoldOut ? 'Out of Stock' : 'Buy Now'}
                </span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Size Picker Modal (opened from the sticky Buy Now bar) */}
      {isSizeModalOpen && product.sizes && product.sizes.length > 0 && (
        <div
          className={`fixed inset-0 z-[100] flex items-end justify-center transition-all duration-300 sm:items-center ${
            isRedirecting ? 'bg-black/75 backdrop-blur-sm cursor-wait' : 'bg-black/50'
          }`}
          onClick={() => !isRedirecting && setIsSizeModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="size-modal-title"
        >
          <div
            className="w-full max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`transition-opacity duration-300 ${isRedirecting ? 'pointer-events-none select-none opacity-30' : ''}`}>
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 id="size-modal-title" className="text-lg font-bold text-gray-900">Select a size</h3>
                <p className="mt-0.5 text-sm text-gray-500 line-clamp-1">{product.name}</p>
              </div>
              <button
                onClick={() => setIsSizeModalOpen(false)}
                disabled={isRedirecting}
                className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {product.sizes.map((size) => {
                const soldOut = size.stock <= 0;
                const active = modalSize === size.size;
                const discount = size.oldPrice && size.oldPrice > size.price
                  ? Math.round(((size.oldPrice - size.price) / size.oldPrice) * 100)
                  : 0;
                return (
                  <button
                    key={size.id}
                    type="button"
                    disabled={soldOut || isRedirecting}
                    onClick={() => setModalSize(size.size)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
                      active
                        ? 'border-gray-950 bg-gray-50 ring-2 ring-gray-950'
                        : soldOut
                        ? 'cursor-not-allowed border-gray-100 bg-gray-50 opacity-60'
                        : 'border-gray-200 hover:border-gray-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                        active ? 'border-gray-950' : 'border-gray-300'
                      }`}>
                        {active && <span className="h-2.5 w-2.5 rounded-full bg-gray-950" />}
                      </span>
                      <div>
                        <div className="font-semibold text-gray-900">{size.size}</div>
                        {soldOut ? (
                          <div className="text-xs text-gray-400">Sold out</div>
                        ) : size.stock <= 5 ? (
                          <div className="text-xs font-medium text-orange-500">Only {size.stock} left</div>
                        ) : null}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-gray-900">₹{size.price.toLocaleString('en-IN')}</div>
                      {discount > 0 && (
                        <div className="text-xs">
                          <span className="text-gray-400 line-through">₹{size.oldPrice!.toLocaleString('en-IN')}</span>
                          <span className="ml-1.5 font-semibold text-green-600">{discount}% off</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            </div>

            <button
              onClick={confirmSizeAndBuy}
              disabled={!modalSize || isRedirecting}
              className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-bold text-white transition-all ${
                isRedirecting
                  ? 'cursor-wait bg-gray-800'
                  : modalSize ? 'bg-gray-950 hover:bg-gray-800 active:scale-[0.99]' : 'cursor-not-allowed bg-gray-300'
              }`}
            >
              {isRedirecting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Taking you to checkout...
                </>
              ) : modalSize
                ? `Continue · ₹${product.sizes.find(s => s.size === modalSize)?.price.toLocaleString('en-IN')}`
                : 'Select a size to continue'}
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes slide-in-left {
          from {
            opacity: 0;
            transform: translateX(-30px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes bounce-slow {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }
        @keyframes slide-down {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slide-in-left {
          animation: slide-in-left 0.6s ease-out;
        }
        .animate-fade-in {
          animation: fade-in 0.4s ease-out;
        }
        .animate-bounce-slow {
          animation: bounce-slow 2s infinite;
        }
        .animate-slide-down {
          animation: slide-down 0.3s ease-out;
        }
        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(24px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.25s ease-out;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </Layout>
  );
}
