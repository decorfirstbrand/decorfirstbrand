'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { Star, X } from 'lucide-react';
import Toast from '@/components/ui/Toast';
import { generateUniqueSlug } from '@/utils/slug';
import { getLowestPriceSize } from '@/lib/productPricing';
import { createPortal } from 'react-dom';

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    images: string[];
    price: number;
    oldPrice?: number;
    rating?: number;
    reviewCount?: number;
    description: string;
    isNewArrival?: boolean;
    isBestSeller?: boolean;
    isHeroProduct?: boolean;
    isLimitted?: boolean;
    stock: number;
    sizes: { size: string; stock: number; price: number; oldPrice?: number }[];
    codEligible?: boolean;
    category: {
      name: string;
    };
    subCategory?: {
      name: string;
    };
  };
  viewMode?: 'grid' | 'list';
  isLimitted?: boolean;
  showAddToCart?: boolean;
  showCategory?: boolean;
  showPrice?: boolean;
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;  
}

export default function ProductCard({ 
  product, 
  viewMode = 'grid',
  isLimitted,
  showAddToCart = true,
  showCategory = true,
  showPrice = true,
  size = 'medium',
  fullWidth = false,
}: ProductCardProps) {
  const router = useRouter();
  const { addToCart, cartItems } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [showSizeModal, setShowSizeModal] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);

  // Generate slug for the product
  const productSlug = generateUniqueSlug(product.name, product.id);

  // Size classes for different card sizes with responsive adjustments
  const sizeClasses = {
    small: {
      container: fullWidth ? "w-full" : "w-[150px] sm:w-[160px]",
      image: fullWidth ? "h-[200px] sm:h-[240px]" : "h-[150px] sm:h-[160px]",
      title: fullWidth ? "text-base sm:text-lg" : "text-xs",
      category: fullWidth ? "text-sm" : "text-xs",
      price: fullWidth ? "text-lg sm:text-xl" : "text-sm"
    },
    medium: {
      container: fullWidth ? "w-full" : "w-[180px] sm:w-[200px]",
      image: fullWidth ? "h-[240px] sm:h-[280px]" : "h-[180px] sm:h-[200px]",
      title: fullWidth ? "text-base sm:text-lg" : "text-sm",
      category: fullWidth ? "text-sm" : "text-xs",
      price: fullWidth ? "text-lg sm:text-xl" : "text-base"
    },
    large: {
      container: fullWidth ? "w-full" : "w-[220px] sm:w-[250px]",
      image: fullWidth ? "h-[280px] sm:h-[320px]" : "h-[220px] sm:h-[250px]",
      title: fullWidth ? "text-lg sm:text-xl" : "text-base",
      category: fullWidth ? "text-base" : "text-sm",
      price: fullWidth ? "text-xl sm:text-2xl" : "text-lg"
    }
  };

  const currentSize = sizeClasses[size];

  // Click outside to close modal
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setShowSizeModal(false);
      }
    };

    if (showSizeModal) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showSizeModal]);

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    handleAddToCart(size);
    setShowSizeModal(false);
  };

  const handleCartButtonClick = () => {
    setSelectedSize('');
    // If product has only one size, add to cart directly
    if (product.sizes && product.sizes.length === 1) {
      handleAddToCart(product.sizes[0].size);
    } else {
      setShowSizeModal(true);
    }
  };

  const handleAddToCart = async (size: string) => {
    setIsAdding(true);
    try {
      const sizeInfo = (product.sizes || []).find(s => s.size === size);
      
      if (!sizeInfo || sizeInfo.stock <= 0) {
        setToastMessage(`Sorry, size ${size} is out of stock`);
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Check if adding one more would exceed stock for this size
      const currentCartItem = cartItems.find(item => 
        item.productId === product.id && item.size === size
      );
      const currentQuantity = currentCartItem?.quantity || 0;
      
      if (currentQuantity + 1 > sizeInfo.stock) {
        setToastMessage(`Sorry, only ${sizeInfo.stock} items available in stock for size ${size}`);
        setToastType('error');
        setShowToast(true);
        return;
      }

      await addToCart({
        id: `${product.id}-${size}`,
        productId: product.id,
        name: product.name,
        price: sizeInfo.price || product.price,
        image: product.images[0],
        size: size,
        codEligible: product.codEligible ?? true
      });
      router.push('/cart');
    } catch (error) {
      console.error('Error adding to cart:', error);
      setToastMessage('Failed to add product to cart');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsAdding(false);
    }
  };
  
  const displayReviewCount = (() => {
  if (!product) return 0;
  return product.reviewCount || 0;
})();

const displayRating = (() => {
  if (!product) return 0;
  return product.rating || 0;
})();

  const calculateDiscount = (sizeInfo: { price: number; oldPrice?: number }) => {
    if (!sizeInfo.oldPrice) return null;
    const discount = Math.round(((sizeInfo.oldPrice - sizeInfo.price) / sizeInfo.oldPrice) * 100);
    return discount;
  };

  // Size with the lowest price, shown on the card
  const lowestSize = getLowestPriceSize(product.sizes);

  const renderStars = () => {
    const rating = displayRating || 0;
    const reviewCount = displayReviewCount || 0;
    
    return (
      <div className="flex items-center gap-1 flex-wrap">
        <div className="flex items-center">
          {[1, 2, 3, 4, 5].map((star) => {
            const isFull = star <= Math.floor(rating);
            const decimalPart = rating % 1;
            const isPartial = star === Math.floor(rating) + 1 && decimalPart > 0;
            const partialPercentage = isPartial ? decimalPart * 100 : 0;
            
            return (
              <div key={star} className="relative">
                <Star size={12} className="text-gray-300" />
                {isFull && (
                  <div className="absolute inset-0 overflow-hidden">
                    <Star size={12} className="fill-yellow-400 text-yellow-400" />
                  </div>
                )}
                {isPartial && (
                  <div className="absolute inset-0 overflow-hidden" style={{ width: `${partialPercentage}%` }}>
                    <Star size={12} className="fill-yellow-400 text-yellow-400" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-1 flex-nowrap">
          {rating > 0 && <span className="text-[10px] md:text-xs text-gray-600">{rating.toFixed(1)}</span>}
          {reviewCount > 0 && (
            <span className="text-[10px] md:text-xs text-gray-500 whitespace-nowrap">
              ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
       {/* Toast Portal - Centered on Screen */}
        {showToast && typeof window !== 'undefined' && createPortal(
          <div className="fixed inset-0 flex items-center justify-center z-[10000] pointer-events-none p-4">
            <Toast
              message={toastMessage}
              type={toastType}
              show={showToast}
              onClose={() => setShowToast(false)}
            />
          </div>,
          document.body
        )}

      <div className={`bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow ${currentSize.container}`}>
        <Link href={`/product/${productSlug}`} className="block relative">
          {(isLimitted || product.isLimitted) && (
            <div className="absolute top-2 right-2 z-10 bg-red-500 text-white px-2 py-1 rounded-md text-xs font-medium transform animate-pulse">
              Limited Deal
            </div>
          )}
          <div className={`relative w-full overflow-hidden ${currentSize.image}`}>
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              className="object-cover transform hover:scale-105 transition-transform duration-300"
            />
          </div>
          
          <div className={fullWidth ? "p-4 sm:p-6" : "p-3 sm:p-4"}>
            {showCategory && (
              <div className={`${currentSize.category} text-gray-500 mb-1 truncate`}>
                {product.category.name} {product.subCategory && '>'} {product.subCategory?.name}
              </div>
            )}
            <h3 className={`${currentSize.title} text-gray-800 font-medium mb-2 line-clamp-2`}>{product.name}</h3>
            <div className="min-h-[20px]">
              {renderStars()}
            </div>
            {showPrice && (
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                {lowestSize ? (
                  <>
                    <span className={`${currentSize.price} text-gray-800 font-medium`}>
                      ₹{lowestSize.price.toLocaleString('en-IN')}
                    </span>
                    {lowestSize.oldPrice && (
                      <>
                        <span className="text-xs text-gray-500 line-through">
                          ₹{lowestSize.oldPrice.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-green-600">
                          {calculateDiscount(lowestSize)}% off
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  <span className={`${currentSize.price} text-gray-800 font-medium`}>₹{product.price.toLocaleString('en-IN')}</span>
                )}
              </div>
            )}
          </div>
        </Link>
        
        {showAddToCart && (
          <div className="px-3 sm:px-4 pb-3 sm:pb-4">
            <button
              onClick={handleCartButtonClick}
              className={`w-full py-2 px-4 rounded-md transition-all duration-200 ${isAdding ? 'bg-gray-500' : 'bg-gray-700 hover:bg-gray-800'} text-white flex items-center justify-center gap-2`}
              disabled={isAdding}
            >
              {isAdding ? (
                <span>Adding...</span>
              ) : (
                <span>Add to Cart</span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Size Selection Modal - Rendered via Portal */}
      {/* Size Selection Modal - Rendered via Portal */}
      {showSizeModal && typeof window !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] text-gray-800 p-4 animate-in fade-in duration-200">
          <div 
            ref={modalRef} 
            className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-300" 
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with gradient background */}
            <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-200">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-gray-700/20 via-transparent to-transparent"></div>
              <button
                onClick={() => setShowSizeModal(false)}
                className="absolute top-3 right-3 sm:top-4 sm:right-4 text-white hover:text-white transition-all duration-200 hover:rotate-90 z-10 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full p-2 shadow-lg"
                aria-label="Close modal"
              >
                <X size={20} strokeWidth={2.5} />
              </button>
              <div className="relative pr-10">
                <h3 className="text-lg sm:text-xl font-bold text-white mb-1">Select Your Size</h3>
                <p className="text-xs sm:text-sm text-gray-300">Choose the perfect fit for you</p>
              </div>
            </div>

            {/* Product Preview */}
            <div className="px-6 py-4 bg-gradient-to-b from-gray-50 to-white border-b border-gray-100">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 rounded-lg overflow-hidden shadow-md flex-shrink-0">
                  <Image
                    src={product.images[0]}
                    alt={product.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-gray-900 line-clamp-1 text-sm">{product.name}</h4>
                  <p className="text-xs text-gray-500 mt-0.5">{product.category.name}</p>
                </div>
              </div>
            </div>

            {/* Size Grid */}
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(product.sizes || []).map((sizeInfo) => {
                  const isOutOfStock = sizeInfo.stock <= 0;
                  const cartItem = cartItems.find(item => item.productId === product.id && item.size === sizeInfo.size);
                  const cartQuantity = cartItem?.quantity || 0;
                  const remainingStock = sizeInfo.stock - cartQuantity;
                  const isStockLow = remainingStock > 0 && remainingStock <= 3;
                  const discount = calculateDiscount(sizeInfo);
                  
                  return (
                    <button
                      key={sizeInfo.size}
                      onClick={() => !isOutOfStock && handleSizeSelect(sizeInfo.size)}
                      className={`relative group p-4 rounded-xl border-2 transition-all duration-200 transform hover:scale-[1.01] text-left ${
                        isOutOfStock 
                          ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-60' 
                          : selectedSize === sizeInfo.size
                          ? 'border-gray-900 bg-gray-900 shadow-lg shadow-gray-900/20'
                          : 'border-gray-200 bg-white hover:border-gray-400 hover:shadow-md'
                      }`}
                      disabled={isOutOfStock}
                    >
                      {/* Size Name */}
                      <div className={`font-semibold text-sm mb-2 pr-8 leading-snug min-h-[2.5rem] flex items-center ${
                        selectedSize === sizeInfo.size ? 'text-white' : 'text-gray-800'
                      }`}>
                        {sizeInfo.size}
                      </div>

                      {/* Price */}
                      <div className={`font-bold text-lg mb-1 ${
                        selectedSize === sizeInfo.size ? 'text-white' : 'text-gray-900'
                      }`}>
                        ₹{sizeInfo.price.toLocaleString('en-IN')}
                      </div>

                      {/* Discount Badge */}
                      {sizeInfo.oldPrice && discount && (
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={`text-sm line-through ${
                            selectedSize === sizeInfo.size ? 'text-gray-300' : 'text-gray-500'
                          }`}>
                            ₹{sizeInfo.oldPrice.toLocaleString('en-IN')}
                          </span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold ${
                            selectedSize === sizeInfo.size 
                              ? 'bg-green-500 text-white' 
                              : 'bg-green-100 text-green-700'
                          }`}>
                            {discount}% OFF
                          </span>
                        </div>
                      )}

                      {/* Stock Status */}
                      <div className={`text-xs font-medium flex items-center gap-1.5 ${
                        isOutOfStock 
                          ? 'text-red-600' 
                          : isStockLow 
                          ? 'text-orange-600' 
                          : selectedSize === sizeInfo.size
                          ? 'text-gray-200'
                          : 'text-gray-600'
                      }`}>
                        {isOutOfStock ? (
                          <>
                            <span className="inline-block w-2 h-2 rounded-full bg-red-500"></span>
                            Out of stock
                          </>
                        ) : isStockLow ? (
                          <>
                            <span className="inline-block w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
                            Only {remainingStock} left
                          </>
                        ) : (
                          <>
                            <span className="inline-block w-2 h-2 rounded-full bg-green-500"></span>
                            In stock
                          </>
                        )}
                      </div>

                      {/* Selected Checkmark */}
                      {selectedSize === sizeInfo.size && !isOutOfStock && (
                        <div className="absolute top-3 right-3 w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-md">
                          <svg className="w-4 h-4 text-gray-900" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Size Guide Link */}
              <div className="mt-6 pt-4 border-t border-gray-100">
                <button className="text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors flex items-center gap-2 mx-auto">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  Size Guide
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
