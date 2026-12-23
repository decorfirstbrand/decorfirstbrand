'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ChevronRight, ChevronLeft, Star, ShoppingBag, X, Sparkles, Award, TrendingUp, Heart, Eye, Zap } from 'lucide-react';
import Toast from '@/components/ui/Toast';
import { useCart } from '@/context/CartContext';
import { getLowestPriceSize } from '@/lib/productPricing';

const BestSellerAndTrending = ({ 
  products = [], 
  bestAndTrendingProductsLoading = false,
  showAllLink = "/shop",
  title = "Best Products"
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAdding, setIsAdding] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  const [showSizeModal, setShowSizeModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [hoveredCard, setHoveredCard] = useState(null);
  const router = useRouter();
  const { addToCart, cartItems } = useCart();

  const scrollContainerRef = useRef(null);
  

  const calculateDiscount = (price, oldPrice) => {
    if (!oldPrice) return 0;
    return Math.round(((oldPrice - price) / oldPrice) * 100);
  };

  const handleCartButtonClick = (product) => {
    if (product.sizes && product.sizes.length === 1) {
      handleAddToCart(product, product.sizes[0].size);
    } else {
      setSelectedProduct(product);
      setShowSizeModal(true);
    }
  };

  const handleSizeSelect = (size) => {
    setSelectedSize(size);
    if (selectedProduct) {
      handleAddToCart(selectedProduct, size);
    }
    setShowSizeModal(false);
    setSelectedProduct(null);
  };

  const handleAddToCart = async (product, size) => {
    setIsAdding(`${product.id}-${size}`);
    try {
      const sizeInfo = (product.sizes || []).find(s => s.size === size);
      
      if (!sizeInfo || sizeInfo.stock <= 0) {
        setToastMessage(`Sorry, size ${size} is out of stock`);
        setToastType('error');
        setShowToast(true);
        return;
      }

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
      setIsAdding(null);

    }
  };

  const [itemsPerView, setItemsPerView] = useState(5);

useEffect(() => {
  const updateItemsPerView = () => {
    if (window.innerWidth < 640) {
      setItemsPerView(1); // Mobile: 1 item at a time
    } else if (window.innerWidth < 1024) {
      setItemsPerView(2); // Tablet: 2 items at a time
    } else {
      setItemsPerView(3); // Desktop: 3 items at a time
    }
  };

  updateItemsPerView();
  window.addEventListener('resize', updateItemsPerView);
  return () => window.removeEventListener('resize', updateItemsPerView);
}, []);

const maxIndex = Math.max(0, products.length - itemsPerView);

const scrollTo = (index) => {
  if (scrollContainerRef.current) {
    const container = scrollContainerRef.current;
    const cardWidth = window.innerWidth < 640 ? 220 : 280; // or 220 if you used 220px above
    const gap = 24;
    const scrollPosition = (cardWidth + gap) * index;
    
    container.scrollTo({ 
      left: scrollPosition, 
      behavior: 'smooth' 
    });
  }
  setCurrentIndex(index);
};

  const handlePrev = () => {
    const newIndex = currentIndex > 0 ? currentIndex - 1 : maxIndex;
    scrollTo(newIndex);
  };

  const handleNext = () => {
    const newIndex = currentIndex < maxIndex ? currentIndex + 1 : 0;
    scrollTo(newIndex);
  };

  return (
    <section className="relative py-20 px-4 sm:px-6 lg:px-8 overflow-hidden bg-white">
      {showToast && (
        <Toast
          message={toastMessage}
          type={toastType}
          show={showToast}
          onClose={() => setShowToast(false)}
        />
      )}

      {/* Animated Background */}
      {/* <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-purple-300/20 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-pink-300/20 rounded-full blur-3xl animate-pulse-slower"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-rose-300/10 rounded-full blur-3xl"></div>
      </div> */}

      {/* Floating Sparkles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <Sparkles className="absolute top-20 left-[10%] w-6 h-6 text-gray-400 animate-pulse" />
        <Sparkles className="absolute top-40 right-[15%] w-8 h-8 text-pink-400 animate-pulse" style={{ animationDelay: '0.5s' }} />
        <Sparkles className="absolute bottom-32 left-[20%] w-5 h-5 text-rose-400 animate-pulse" style={{ animationDelay: '1s' }} />
        <Sparkles className="absolute bottom-20 right-[25%] w-7 h-7 text-gray-400 animate-pulse" style={{ animationDelay: '1.5s' }} />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Premium Header */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center gap-6 mb-6 flex-wrap">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight">
              <span className="bg-gradient-to-r from-gray-800 via-gray-900 to-black bg-clip-text text-transparent drop-shadow-2xl">
                {title}
              </span>
            </h2>
          </div>
          <div className="flex items-center justify-center gap-3 mb-4">
            <Link 
              href={`/shop/${showAllLink}`}
              className="text-gray-900 font-bold text-base sm:text-lg hover:text-gray-600 transition-colors duration-300 flex items-center gap-1 underline"
            >
              <span>SHOW ALL</span>
            </Link>
          </div>
        </div>

        {/* Products Display */}
        {bestAndTrendingProductsLoading ? (
          <div className="flex justify-center items-center h-[600px]">
            <div className="relative">
              <div className="animate-spin rounded-full h-24 w-24 border-t-4 border-b-4 border-purple-500"></div>
              <Sparkles className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-10 h-10 text-gray-400 animate-pulse" />
            </div>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-32 bg-white/60 backdrop-blur-sm rounded-3xl border border-purple-200/50 shadow-xl">
            <div className="mb-4">
              <Award className="w-16 h-16 text-gray-400 mx-auto" />
            </div>
            <p className="text-gray-600 text-xl font-medium">No Best Seller Products Available</p>
          </div>
        ) : (
          <div className="relative">
            {/* Navigation Arrows */}
            {products.length > itemsPerView && (
              <>
                <button
                  onClick={handlePrev}
                  className="absolute -left-6 top-1/2 -translate-y-1/2 z-30 opacity-100 transition-all duration-300 hover:scale-110"
                >
                  <div className="relative group/btn">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full blur-xl opacity-50 group-hover/btn:opacity-75 transition-opacity"></div>
                    <div className="relative bg-white/95 backdrop-blur-xl border-2 border-purple-300/50 p-4 rounded-full shadow-2xl hover:bg-white transition-all">
                      <ChevronLeft className="w-7 h-7 text-gray-400" strokeWidth={3} />
                    </div>
                  </div>
                </button>

                <button
                  onClick={handleNext}
                  className="absolute -right-6 top-1/2 -translate-y-1/2 z-30 opacity-100 transition-all duration-300 hover:scale-110"
                >
                  <div className="relative group/btn">
                    <div className="absolute inset-0 bg-gradient-to-r from-pink-500 to-rose-500 rounded-full blur-xl opacity-50 group-hover/btn:opacity-75 transition-opacity"></div>
                    <div className="relative bg-white/95 backdrop-blur-xl border-2 border-pink-300/50 p-4 rounded-full shadow-2xl hover:bg-white transition-all">
                      <ChevronRight className="w-7 h-7 text-pink-600" strokeWidth={3} />
                    </div>
                  </div>
                </button>
              </>
            )}

            {/* Products Grid */}
            <div 
              ref={scrollContainerRef}
              className="overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory pb-4 group/section"
            >
              <div className="flex gap-6">
                {products.map((product, index) => {
                  console.log('Product rating data:', {
                  id: product.id,
                  rating: product.rating,
                  reviews: product.reviews,
                  reviewCount: product.reviewCount
                });
                  const sizeInfo = getLowestPriceSize<any>(product.sizes);
                  const price = sizeInfo?.price || product.price;
                  const oldPrice = sizeInfo?.oldPrice || product.oldPrice;
                  const discount = calculateDiscount(price, oldPrice);

                  return (
                    <div 
                      key={product.id}
                      className="flex-none w-[calc(20%-1.2rem)] min-w-[220px] sm:min-w-[280px] snap-start"
                      onMouseEnter={() => setHoveredCard(product.id)}
                      onMouseLeave={() => setHoveredCard(null)}
                    >
                      <div className="group/card relative h-full">
                        {/* Magical Glow Effect */}
                        <div className={`absolute -inset-1 bg-gradient-to-r from-gray-600 via-gray-700 to-gray-800-rose-500 rounded-3xl blur-xl opacity-0 group-hover/card:opacity-30 transition-all duration-500 ${hoveredCard === product.id ? 'animate-pulse' : ''}`}></div>
                        
                        {/* Card Container */}
                        <div className="relative h-full bg-white/90 backdrop-blur-xl rounded-2xl overflow-hidden border-2 border-purple-200/50 shadow-xl group-hover/card:border-purple-400/70 group-hover/card:shadow-2xl transition-all duration-500 flex flex-col">
                          
                          {/* Image Section */}
                          <Link 
                            href={`/product/${product.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative block"
                          >
                            <div className="relative aspect-square overflow-hidden">
                              <Image
                                src={product.images?.[0] || '/placeholder.jpg'}
                                alt={product.name}
                                fill
                                className="object-cover transform group-hover/card:scale-110 transition-transform duration-700"
                              />
                              
                              {/* Gradient Overlay */}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-500"></div>

                              {/* Discount Badge */}
                              {discount > 0 && (
                                <div className="absolute top-3 left-3 z-10">
                                  <div className="relative">
                                    <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-black rounded-xl blur-md opacity-70 animate-pulse"></div>
                                    <div className="relative bg-gradient-to-br from-gray-800 to-black text-white px-3 py-1.5 rounded-xl font-black text-base shadow-xl border-2 border-white/40">
                                      {discount}% OFF
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Bestseller Badge */}
                              <div className="absolute top-3 right-3 z-10">
                                <div className="relative">
                                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full blur-md opacity-70 animate-pulse"></div>
                                  <div className="relative bg-gradient-to-br from-yellow-400 to-orange-500 p-2 rounded-full shadow-xl border-2 border-white/40">
                                    <Award className="w-5 h-5 text-white" />
                                  </div>
                                </div>
                              </div>

                              {/* Quick View Overlay */}
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity duration-300">
                                <div className="bg-white/95 backdrop-blur-md text-gray-900 px-5 py-2.5 rounded-full font-bold text-sm shadow-2xl flex items-center gap-2 transform scale-90 group-hover/card:scale-100 transition-transform">
                                  <Eye className="w-4 h-4" />
                                  <span>Quick View</span>
                                </div>
                              </div>
                            </div>
                          </Link>

                          {/* Product Details */}
                          <div className="p-5 flex flex-col flex-grow">
                            {/* Product Name */}
                            <Link 
                              href={`/product/${product.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2 group-hover/card:text-gray-400 transition-colors leading-tight">
                                {product.name}
                              </h3>
                            </Link>

                            {/* Rating */}
                            {product.rating > 0 && product.reviewCount > 0 && (
                              <div className="flex items-center gap-1.5 mb-3 flex-wrap">
                                <div className="flex items-center">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                                        i < Math.floor(product.rating)
                                          ? 'text-yellow-400 fill-yellow-400'
                                          : 'text-gray-300'
                                      }`}
                                    />
                                  ))}
                                </div>
                                {((product.reviewCount && product.reviewCount > 0) || (product.reviews && product.reviews > 0)) && (
                                  <span className="text-xs sm:text-sm text-gray-600 font-medium whitespace-nowrap">
                                    {product.rating.toFixed(1)} ({product.reviewCount || product.reviews} {(product.reviewCount || product.reviews) === 1 ? 'review' : 'reviews'})
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Price Section */}
                            <div className="mb-4">
                              <div className="flex items-end gap-2 mb-1">
                                <span className="text-2xl font-black text-gray-900">
                                  ₹{price?.toLocaleString()}
                                </span>
                                {oldPrice && (
                                  <span className="text-sm text-gray-500 line-through mb-0.5">
                                    ₹{oldPrice.toLocaleString()}
                                  </span>
                                )}
                              </div>
                              {oldPrice && (
                                <div className="text-green-600 font-bold text-xs">
                                  Save ₹{(oldPrice - price).toLocaleString()}
                                </div>
                              )}
                            </div>

                            {/* Sold Count */}
                            {product.soldCount && (
                              <div className="flex items-center gap-1.5 mb-4 text-xs font-semibold text-gray-400 bg-purple-50 px-3 py-1.5 rounded-full w-fit">
                                <TrendingUp className="w-3.5 h-3.5" />
                                <span>{product.soldCount}</span>
                              </div>
                            )}

                            {/* Action Buttons */}
                            <div className="mt-auto space-y-2">
                              <button
                                onClick={() => handleCartButtonClick(product)}
                                disabled={isAdding === `${product.id}-${selectedSize || product.sizes?.[0]?.size}`}
                                className="w-full group/btn relative overflow-hidden bg-gradient-to-r from-gray-800 via-gray-900 to-black text-white px-4 py-3 rounded-xl font-bold text-sm shadow-lg hover:shadow-purple-500/50 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                              >
                                <div className="absolute inset-0 bg-gradient-to-r from-purple-700 via-pink-700 to-rose-700 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300"></div>
                                <div className="relative flex items-center justify-center gap-2">
                                  {isAdding === `${product.id}-${selectedSize || product.sizes?.[0]?.size}` ? (
                                    <>
                                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                      <span>Adding...</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShoppingBag className="w-4 h-4" />
                                      <span>Add to Cart</span>
                                    </>
                                  )}
                                </div>
                              </button>

                              <Link 
                                href={`/product/${product.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full block text-center bg-white/80 backdrop-blur-xl border-2 border-purple-200/50 text-gray-400 px-4 py-2.5 rounded-xl hover:bg-white hover:border-purple-400 transition-all duration-300 font-semibold text-sm"
                              >
                                View Details
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-center items-center gap-4 mt-8">
              <Link 
                  href={`/shop/${showAllLink}`}
                  className="text-gray-900 font-bold text-sm hover:text-gray-600 transition-colors duration-300 flex items-center gap-1 underline"
                >
                  <span>SHOW ALL</span>
                </Link>
            </div>

           {/* Pagination Dots with Show All */}
            {products.length > itemsPerView && (              
              <div className="flex justify-center items-center gap-4 mt-8">
                <div className="flex gap-2">
                  {[...Array(maxIndex + 1)].map((_, index) => (
                    <button
                      key={index}
                      onClick={() => scrollTo(index)}
                      className="group/dot relative"
                    >
                      <div className={`h-2.5 rounded-full transition-all duration-300 ${
                        index === currentIndex 
                          ? 'w-10 bg-gradient-to-r from-gray-800 via-gray-900 to-black shadow-lg' 
                          : 'w-2.5 bg-purple-300/60 hover:bg-purple-400'
                      }`}></div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Premium Size Selection Modal */}
      {showSizeModal && selectedProduct && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn" onClick={() => setShowSizeModal(false)}>
          <div className="relative bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 max-w-lg w-full border-2 border-purple-500/30 shadow-2xl animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            
            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-40 h-40 bg-purple-500/20 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-40 h-40 bg-pink-500/20 rounded-full blur-3xl"></div>
            
            {/* Close Button */}
            <button
              onClick={() => {
                setShowSizeModal(false);
                setSelectedProduct(null);
              }}
              className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full z-10"
            >
              <X size={24} />
            </button>

            {/* Modal Header */}
            <div className="relative mb-8">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-3xl font-black text-white">Select Size</h3>
              </div>
              <p className="text-gray-400 text-sm">Choose your preferred size to continue</p>
            </div>

            {/* Product Preview */}
            <div className="relative mb-6 bg-white/5 backdrop-blur-xl rounded-2xl p-4 border border-white/10">
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                  <Image
                    src={selectedProduct.images?.[0] || '/placeholder.jpg'}
                    alt={selectedProduct.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-grow">
                  <h4 className="text-white font-bold text-sm mb-1 line-clamp-2">{selectedProduct.name}</h4>
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                    <span className="text-gray-300 text-sm">{selectedProduct.rating || '4.5'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Size Options Grid */}
            <div className="relative grid grid-cols-2 gap-4">
              {(selectedProduct.sizes || []).map((sizeInfo) => {
                const isOutOfStock = sizeInfo.stock <= 0;
                const cartItem = cartItems.find(item => item.productId === selectedProduct.id && item.size === sizeInfo.size);
                const cartQuantity = cartItem?.quantity || 0;
                const remainingStock = sizeInfo.stock - cartQuantity;
                const isStockLow = remainingStock > 0 && remainingStock <= 3;
                const sizeDiscount = calculateDiscount(sizeInfo.price, sizeInfo.oldPrice);
                
                return (
                  <button
                    key={sizeInfo.size}
                    onClick={() => !isOutOfStock && handleSizeSelect(sizeInfo.size)}
                    disabled={isOutOfStock}
                    className={`group/size relative p-5 rounded-2xl border-2 transition-all duration-300 ${
                      isOutOfStock 
                        ? 'border-gray-700 bg-gray-800/50 cursor-not-allowed opacity-50' 
                        : 'border-white/20 bg-white/5 hover:bg-white/10 hover:border-purple-500 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/20'
                    } ${selectedSize === sizeInfo.size ? 'border-purple-500 bg-purple-500/20' : ''}`}
                  >
                    {/* Size Label */}
                    <div className="text-white font-black text-xl mb-2">{sizeInfo.size}</div>
                    
                    {/* Price */}
                    <div className="flex items-baseline gap-2 mb-2">
                      <span className="text-white font-bold text-lg">₹{sizeInfo.price.toLocaleString('en-IN')}</span>
                      {sizeInfo.oldPrice && (
                        <span className="text-gray-400 text-sm line-through">₹{sizeInfo.oldPrice.toLocaleString('en-IN')}</span>
                      )}
                    </div>
                    
                    {/* Discount Badge */}
                    {sizeDiscount > 0 && (
                      <div className="inline-block bg-green-500/20 text-green-400 text-xs font-bold px-2 py-1 rounded-lg mb-2">
                        {sizeDiscount}% OFF
                      </div>
                    )}
                    
                    {/* Stock Status */}
                    <div className={`text-xs font-semibold ${
                      isOutOfStock ? 'text-red-400' : 
                      isStockLow ? 'text-orange-400' : 
                      'text-green-400'
                    }`}>
                      {isOutOfStock ? '⚠️ Out of stock' : 
                       isStockLow ? `⚡ Only ${remainingStock} left!` :
                       '✓ In stock'}
                    </div>

                    {/* Hover Glow Effect */}
                    {!isOutOfStock && (
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-500/0 via-pink-500/0 to-rose-500/0 group-hover/size:from-purple-500/10 group-hover/size:via-pink-500/10 group-hover/size:to-rose-500/10 transition-all duration-300"></div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.6; }
        }

        @keyframes pulse-slower {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.4; }
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes scaleIn {
          from { 
            opacity: 0;
            transform: scale(0.9);
          }
          to { 
            opacity: 1;
            transform: scale(1);
          }
        }

        .animate-pulse-slow {
          animation: pulse-slow 4s ease-in-out infinite;
        }

        .animate-pulse-slower {
          animation: pulse-slower 6s ease-in-out infinite;
        }

        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }

        .animate-scaleIn {
          animation: scaleIn 0.3s ease-out;
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </section>
  );
};

export default BestSellerAndTrending;
