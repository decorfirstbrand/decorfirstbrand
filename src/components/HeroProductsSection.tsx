'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ChevronRight, Star, ShoppingBag, X, Sparkles, Shield, Truck, RotateCcw } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import Toast from '@/components/ui/Toast';
import { getLowestPriceSize } from '@/lib/productPricing';

const HeroProductsSection = ({ 
  heroProducts = [], 
  heroProductsLoading = false
}) => {
  const [currentProduct, setCurrentProduct] = useState(0);
  const [isAdding, setIsAdding] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [showSizeModal, setShowSizeModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [selectedSize, setSelectedSize] = useState('');
  
  const router = useRouter();
  const { addToCart, cartItems } = useCart();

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

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    if (selectedProduct) {
      handleAddToCart(selectedProduct, size);
    }
    setShowSizeModal(false);
    setSelectedProduct(null);
  };

  const handleAddToCart = async (product, size: string) => {
    setIsAdding(true);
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
      setIsAdding(false);
    }
  };

  const scrollToProduct = (index) => {
    const container = document.getElementById('hero-products-scroll');
    if (container) {
      const scrollWidth = container.scrollWidth / heroProducts.length;
      container.scrollTo({ left: scrollWidth * index, behavior: 'smooth' });
    }
    setCurrentProduct(index);
  };

  return (
    <section className="relative py-16 px-4 sm:px-6 lg:px-8 overflow-hidden bg-white">
      {showToast && (
        <Toast
          message={toastMessage}
          type={toastType}
          show={showToast}
          onClose={() => setShowToast(false)}
        />
      )}

      {/* Subtle Pattern Background */}
      <div className="absolute inset-0 overflow-hidden opacity-40">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle, rgba(0, 0, 0, 0.05) 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Elegant Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center mb-6">
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-gray-600 via-gray-700 to-gray-800 rounded-full blur-xl opacity-30 group-hover:opacity-50 transition-opacity"></div>
              <div className="relative bg-gradient-to-r from-gray-700 via-gray-800 to-black px-6 py-2 rounded-full flex items-center gap-2 shadow-2xl border border-gray-300/30">
                <Sparkles className="w-4 h-4 text-white animate-pulse" />
                <span className="text-white font-bold text-sm uppercase tracking-widest">Hero Collection</span>
                <Sparkles className="w-4 h-4 text-white animate-pulse" />
              </div>
            </div>
          </div>

          <h2 className="text-4xl sm:text-5xl md:text-6xl font-black mb-4 tracking-tight">
            <span className="bg-gradient-to-r from-gray-800 via-gray-900 to-black bg-clip-text text-transparent drop-shadow-lg">
              STAR PRODUCTS
            </span>
          </h2>

          <p className="text-gray-700 text-base sm:text-lg max-w-2xl mx-auto font-light">
            Handpicked excellence. The finest pieces in our collection.
          </p>
        </div>

        {/* Products Display */}
        {heroProductsLoading ? (
          <div className="flex justify-center items-center h-[500px]">
            <div className="relative">
              <div className="animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-gray-900"></div>
              <Sparkles className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-gray-900 animate-pulse" />
            </div>
          </div>
        ) : heroProducts.length === 0 ? (
          <div className="text-center py-20 bg-white/60 backdrop-blur-sm rounded-3xl border border-gray-300/50 shadow-lg">
            <p className="text-gray-600 text-lg">No Hero Products Available</p>
          </div>
        ) : (
          <div className="relative group/section">
            {/* Navigation Arrows */}
            {heroProducts.length > 1 && (
              <>
                <button
                  onClick={() => scrollToProduct((currentProduct - 1 + heroProducts.length) % heroProducts.length)}
                  className="absolute left-2 sm:-left-6 top-1/2 -translate-y-1/2 z-30 opacity-100 transition-all duration-300"
                >
                  <div className="relative group/btn">
                    <div className="absolute inset-0 bg-gradient-to-r from-gray-600 to-gray-700 rounded-full blur-lg opacity-40 group-hover/btn:opacity-60 transition-opacity"></div>
                    <div className="relative bg-white/90 backdrop-blur-xl border border-gray-300/50 p-3 rounded-full shadow-2xl hover:bg-white transition-all hover:scale-110">
                      <ChevronRight className="w-6 h-6 text-gray-900 rotate-180" strokeWidth={2.5} />
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => scrollToProduct((currentProduct + 1) % heroProducts.length)}
                  className="absolute right-2 sm:-right-6 top-1/2 -translate-y-1/2 z-30 opacity-100 transition-all duration-300"
                >
                  <div className="relative group/btn">
                    <div className="absolute inset-0 bg-gradient-to-r from-gray-600 to-gray-700 rounded-full blur-lg opacity-40 group-hover/btn:opacity-60 transition-opacity"></div>
                    <div className="relative bg-white/90 backdrop-blur-xl border border-gray-300/50 p-3 rounded-full shadow-2xl hover:bg-white transition-all hover:scale-110">
                      <ChevronRight className="w-6 h-6 text-gray-900" strokeWidth={2.5} />
                    </div>
                  </div>
                </button>
              </>
            )}

            {/* Scrollable Container */}
            <div 
              id="hero-products-scroll"
              className="overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory"
            >
              <div className="flex gap-8">
                {heroProducts.map((product, index) => {
                  const sizeInfo = getLowestPriceSize<any>(product.sizes);
                  const price = sizeInfo?.price || product.price;
                  const oldPrice = sizeInfo?.oldPrice || product.oldPrice;
                  const discount = calculateDiscount(price, oldPrice);

                  return (
                    <div 
                      key={product.id}
                      className="flex-none w-full snap-center"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr,1fr] gap-8 lg:gap-12 items-center">
                        {/* Image Section - Premium Card */}
                        <div className="relative group/card">
                          <Link 
                            href={`/product/${product.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block"
                          >
                            {/* Glow Effect */}
                            <div className="absolute -inset-6 bg-gradient-to-r from-orange-400/15 via-amber-400/15 to-yellow-400/15 rounded-3xl blur-3xl opacity-0 group-hover/card:opacity-100 transition-opacity duration-700"></div>
                            
                            {/* Card Container */}
                            <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl overflow-hidden border border-gray-300/50 shadow-xl group-hover/card:border-gray-400/70 transition-all duration-500">
                              {/* Image */}
                              <div className="relative aspect-[4/3] overflow-hidden">
                                <Image
                                  src={product.images?.[0] || '/placeholder.jpg'}
                                  alt={product.name}
                                  fill
                                  className="object-cover transform group-hover/card:scale-110 transition-transform duration-700"
                                />
                                
                                {/* Gradient Overlay */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-60"></div>

                                {/* Discount Badge */}
                                {discount > 0 && (
                                  <div className="absolute top-4 left-4 z-10">
                                    <div className="relative group/badge">
                                      <div className="absolute inset-0 bg-red-500 rounded-xl blur-md opacity-60 animate-pulse"></div>
                                      <div className="relative bg-gradient-to-br from-red-500 to-pink-600 text-white px-4 py-2 rounded-xl font-black text-lg shadow-2xl border-2 border-white/30">
                                        -{discount}%
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {product.category?.name && (
  <div className="absolute top-4 right-4 z-10">
    <div className="relative group/category">
      <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg blur-lg opacity-50 animate-pulse"></div>
      <div className="relative bg-white/95 backdrop-blur-md text-gray-900 px-3 py-1.5 rounded-lg font-bold text-xs uppercase tracking-wide shadow-xl border border-gray-300/50">
        {product.category.name}
      </div>
    </div>
  </div>
)}

                                {/* View Details Hint */}
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity duration-300">
                                  <div className="bg-white/90 backdrop-blur-md text-gray-900 px-6 py-3 rounded-full font-semibold text-sm shadow-xl flex items-center gap-2 transform scale-95 group-hover/card:scale-100 transition-transform">
                                    <span>Click to View Details</span>
                                    <ChevronRight className="w-4 h-4" />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </Link>
                        </div>

                        {/* Details Section - Elegant Layout */}
                        <div className="space-y-6">
                          {/* Product Name */}
                          <div>
                            {/* Ultra-Premium Category Badge */}
                            {product.category?.name && (
                              <div className="mb-4">
                                <div className="relative inline-flex group/category">
                                  {/* Animated Glow Background */}
                                  <div className="absolute -inset-1 bg-gradient-to-r from-gray-700 via-gray-800 to-black rounded-full opacity-75 blur-lg group-hover/category:opacity-100 animate-pulse"></div>
                                  
                                  {/* Main Badge */}
                                  <div className="relative">
                                    {/* Shine Effect */}
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 translate-x-[-200%] group-hover/category:translate-x-[200%] transition-transform duration-1000"></div>
                                    
                                    {/* Badge Content */}
                                    <div className="relative flex items-center gap-2 bg-gradient-to-r from-gray-700 via-gray-800 to-black px-5 py-2 rounded-full shadow-2xl border-2 border-white/30">
                                      {/* Sparkle Icon */}
                                      <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
                                      
                                      {/* Category Text */}
                                      <span className="text-white font-black text-xs uppercase tracking-[0.15em] drop-shadow-lg">
                                        {product.category.name}
                                      </span>
                                      
                                      {/* Sparkle Icon */}
                                      <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}

                            <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight mb-2">
                              {product.name}
                            </h3>
                            <div className="h-1 w-20 bg-gradient-to-r from-gray-700 via-gray-800 to-black rounded-full"></div>
                          </div>

                          {/* Price Card */}
                          <div className="bg-gradient-to-br from-white/90 to-white/70 backdrop-blur-xl border border-gray-300/50 rounded-2xl p-6 shadow-lg">
                            <div className="flex items-end gap-3 mb-2">
                              <span className="text-4xl font-black text-gray-900">
                                ₹{price?.toLocaleString()}
                              </span>
                              {oldPrice && (
                                <span className="text-lg text-gray-500 line-through mb-1">
                                  ₹{oldPrice.toLocaleString()}
                                </span>
                              )}
                            </div>
                            {oldPrice && (
                              <div className="flex items-center gap-2">
                                <span className="text-green-400 font-bold text-sm">
                                  You save ₹{(oldPrice - price).toLocaleString()}
                                </span>
                                <span className="text-green-400 text-xs">
                                  ({discount}% OFF)
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Features Grid */}
                          <div className="grid grid-cols-2 gap-3">
                            {[
                              { icon: Shield, text: 'Premium Quality', color: 'from-blue-500 to-cyan-500' },
                              { icon: Truck, text: 'Free Shipping', color: 'from-green-500 to-emerald-500' },
                              { icon: RotateCcw, text: '7-Day Returns', color: 'from-orange-500 to-red-500' },
                              { icon: Star, text: 'Top Rated', color: 'from-yellow-500 to-orange-500' }
                            ].map((feature, i) => {
                              const IconComponent = feature.icon;
                              return (
                                <div key={i} className="group/feature bg-white/70 backdrop-blur-xl border border-gray-300/50 rounded-xl p-3 hover:bg-white/90 transition-all duration-300 hover:scale-105 hover:border-orange-300">
                                  <div className="flex items-center gap-2">
                                    <div className={`bg-gradient-to-br ${feature.color} p-2 rounded-lg shadow-lg`}>
                                      <IconComponent className="w-4 h-4 text-white" />
                                    </div>
                                    <span className="text-gray-900 text-sm font-medium">{feature.text}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* CTA Buttons */}
                          <div className="flex gap-3">
                            <button
                              onClick={() => handleCartButtonClick(product)}
                              disabled={isAdding}
                              className="flex-1 group/btn relative overflow-hidden bg-gradient-to-r from-gray-800 via-gray-900 to-black text-white px-6 py-4 rounded-xl font-bold text-base shadow-lg hover:shadow-gray-500/50 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                            >
                              <div className="absolute inset-0 bg-gradient-to-r from-black via-gray-900 to-gray-800 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300"></div>
                              <div className="relative flex items-center justify-center gap-2">
                                {isAdding ? (
                                  <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    <span>Adding to Cart...</span>
                                  </>
                                ) : (
                                  <>
                                    <ShoppingBag className="w-5 h-5" />
                                    <span>Add to Cart</span>
                                  </>
                                )}
                              </div>
                            </button>

                            <Link 
                              href={`/product/${product.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-white/80 backdrop-blur-xl border border-gray-300/50 text-gray-900 px-6 py-4 rounded-xl hover:bg-white transition-all duration-300 hover:scale-105 font-semibold text-base whitespace-nowrap flex items-center justify-center gap-2 shadow-lg"
                            >
                              <span>View Details</span>
                              <ChevronRight className="w-5 h-5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Elegant Dots Indicator */}
            {heroProducts.length > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                {heroProducts.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => scrollToProduct(index)}
                    className="group/dot relative"
                  >
                    <div className={`h-2 rounded-full transition-all duration-300 ${
                      index === currentProduct 
                        ? 'w-8 bg-gradient-to-r from-gray-700 via-gray-800 to-black' 
                        : 'w-2 bg-gray-300/60 hover:bg-gray-400'
                    }`}></div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Premium Size Selection Modal */}
      {showSizeModal && selectedProduct && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowSizeModal(false)}>
          <div className="relative bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-8 max-w-md w-full border border-white/20 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {/* Close Button */}
            <button
              onClick={() => {
                setShowSizeModal(false);
                setSelectedProduct(null);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
            >
              <X size={24} />
            </button>

            {/* Modal Header */}
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-white mb-2">Select Size</h3>
              <p className="text-gray-400 text-sm">Choose your preferred size to continue</p>
            </div>

            {/* Size Options */}
            <div className="grid grid-cols-2 gap-3">
              {(selectedProduct.sizes || []).map((sizeInfo) => {
                const isOutOfStock = sizeInfo.stock <= 0;
                const cartItem = cartItems.find(item => item.productId === selectedProduct.id && item.size === sizeInfo.size);
                const cartQuantity = cartItem?.quantity || 0;
                const remainingStock = sizeInfo.stock - cartQuantity;
                const isStockLow = remainingStock > 0 && remainingStock <= 3;
                
                return (
                  <button
                    key={sizeInfo.size}
                    onClick={() => !isOutOfStock && handleSizeSelect(sizeInfo.size)}
                    disabled={isOutOfStock}
                    className={`group relative p-4 rounded-xl border-2 transition-all duration-300 ${
                      isOutOfStock 
                        ? 'border-gray-700 bg-gray-800/50 cursor-not-allowed opacity-50' 
                        : 'border-white/20 bg-white/5 hover:bg-white/10 hover:border-purple-500 hover:scale-105'
                    } ${selectedSize === sizeInfo.size ? 'border-purple-500 bg-purple-500/20' : ''}`}
                  >
                    <div className="text-white font-bold text-lg mb-1">{sizeInfo.size}</div>
                    <div className="text-white font-semibold text-base mb-1">₹{sizeInfo.price.toLocaleString('en-IN')}</div>
                    {sizeInfo.oldPrice && (
                      <div className="text-green-400 text-xs font-semibold mb-1">
                        {calculateDiscount(sizeInfo.price, sizeInfo.oldPrice)}% OFF
                      </div>
                    )}
                    <div className={`text-xs font-medium ${
                      isOutOfStock ? 'text-red-400' : 
                      isStockLow ? 'text-orange-400' : 
                      'text-gray-400'
                    }`}>
                      {isOutOfStock ? '⚠️ Out of stock' : 
                       isStockLow ? `⚡ Only ${remainingStock} left!` :
                       '✓ In stock'}
                    </div>

                    {!isOutOfStock && (
                      <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/0 via-pink-500/0 to-orange-500/0 group-hover:from-purple-500/10 group-hover:via-pink-500/10 group-hover:to-orange-500/10 transition-all duration-300"></div>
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

        .animate-pulse-slow {
          animation: pulse-slow 4s ease-in-out infinite;
        }

        .animate-pulse-slower {
          animation: pulse-slower 6s ease-in-out infinite;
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

export default HeroProductsSection;
