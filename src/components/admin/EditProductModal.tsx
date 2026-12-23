"use client";

import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import Image from 'next/image';
import CloudinaryUpload from '@/components/common/CloudinaryUpload';
import { Product } from '@/types/product';

interface ProductSizeFormData {
  id?: string;
  size: string;
  description?: string;
  uniqueFeatures?: string;
  productDetails?: string;
  careInstructions?: string;
  deliveryReturns?: string;
  oldPrice?: number;
  price: number;
  stock: number;
  isLimitedTimeDeal: boolean;
  dealStartTime?: string;
  dealEndTime?: string;
  dealQuantityLimit?: number;
  productId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface ProductSize {
  size: string;
  description?: string;
  uniqueFeatures?: string;
  productDetails?: string;
  careInstructions?: string;
  deliveryReturns?: string;
  oldPrice?: number;
  price: number;
  stock: number;
  isLimitedTimeDeal: boolean;
  dealStartTime?: string;
  dealEndTime?: string;
  dealQuantityLimit?: number;
}

interface Category {
  id: string;
  name: string;
  subCategories: SubCategory[];
}

interface SubCategory {
  id: string;
  name: string;
}

interface EditProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: Partial<Product>) => void;
  product: Product;
}

export default function EditProductModal({ isOpen, onClose, onSave, product }: EditProductModalProps) {
  const [name, setName] = useState(product.name);
  const [nickname, setNickname] = useState(product.nickname);
  const [categoryId, setCategoryId] = useState(product.category?.id || '');
  const [subCategoryId, setSubCategoryId] = useState(product.subCategory?.id || '');
  const [categories, setCategories] = useState<Category[]>([]);
  const [oldPrice, setOldPrice] = useState(product.oldPrice || 0);
  const [price, setPrice] = useState(product.price);
  const [stock, setStock] = useState(product.stock);
  const [weeklySales, setWeeklySales] = useState(product.weeklySales || 0);
  // type ProductStatus = 'In Stock' | 'Limited Stock' | 'Out of Stock';
  // const [status, setStatus] = useState<ProductStatus>(product.status as ProductStatus);
  const [isLimitedTimeDeal, setIsLimitedTimeDeal] = useState(product.isLimitedTimeDeal || false);
  const [dealStartTime, setDealStartTime] = useState(product.dealStartTime || '');
  const [dealEndTime, setDealEndTime] = useState(product.dealEndTime || '');
  // const [dealQuantityLimit, setDealQuantityLimit] = useState(product.dealQuantityLimit || 0);
  const [isBestSeller, setIsBestSeller] = useState(product.isBestSeller || false);
  const [isHeroProduct, setIsHeroProduct] = useState(product.isHeroProduct || false);
  const [isTrendingBedsheet, setIsTrendingBedsheet] = useState(product.isTrendingBedsheet || false);
  const [isTrendingFittedbedsheet, setIsTrendingFittedbedsheet] = useState(product.isTrendingFittedbedsheet || false);
  const [isBestsellerBedsheet, setIsBestsellerBedsheet] = useState(product.isBestsellerBedsheet || false);
  const [isBestsellerFittedbedsheet, setIsBestsellerFittedbedsheet] = useState(product.isBestsellerFittedbedsheet || false);
  const [isNewArrival, setIsNewArrival] = useState(product.isNewArrival || false);
  const [imagePreviews, setImagePreviews] = useState<string[]>(product.images);
  const [imageError, setImageError] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isTop10, setIsTop10] = useState(product.isTop10 || false);
  const [isTop20, setIsTop20] = useState(product.isTop20 || false);
  const [isLimitted, setIsLimitted] = useState(product.isLimitted || false);
  const [ratingCount, setRatingCount] = useState<string>(product.ratingCount?.toString() || '');
  const [ratingStar, setRatingStar] = useState<string>(product.ratingStar?.toString() || '');
  const [codEligible, setCodEligible] = useState(product.codEligible ?? true);
  const [sizes, setSizes] = useState<ProductSize[]>(product.sizes || []);
  const [selectedSizeIndex, setSelectedSizeIndex] = useState<number>(-1);
  const [currentSize, setCurrentSize] = useState<ProductSize>({
    size: '',
    description: '',
    uniqueFeatures: '',
    productDetails: '',
    careInstructions: '',
    deliveryReturns: '',
    oldPrice: 0,
    price: 0,
    stock: 0,
    isLimitedTimeDeal: false,
    dealStartTime: '',
    dealEndTime: '',
    dealQuantityLimit: 0
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/admin/categories');
      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      setCategories(data.categories);
    } catch (error) {
      console.error('Error fetching categories:', error);
      setError('Failed to load categories');
    }
  };

  useEffect(() => {
    setName(product.name);
    setNickname(product.nickname);
    setCategoryId(product.category?.id || '');
    setSubCategoryId(product.subCategory?.id || '');
    setOldPrice(product.oldPrice || 0);
    setPrice(product.price);
    setStock(product.stock);
    setWeeklySales(product.weeklySales || 0);
    // setStatus(product.status);
    setIsLimitedTimeDeal(product.isLimitedTimeDeal || false);
    setDealStartTime(product.dealStartTime || '');
    setDealEndTime(product.dealEndTime || '');
    // setDealQuantityLimit(product.dealQuantityLimit || 0);
    setIsTop10(product.isTop10 || false);
    setIsTop20(product.isTop20 || false);
    setIsLimitted(product.isLimitted || false);
    setRatingCount(product.ratingCount?.toString() || '');
    setRatingStar(product.ratingStar?.toString() || '');
    setCodEligible(product.codEligible ?? true);
    setImagePreviews(product.images);
    setSizes(product.sizes || []);
    setSelectedSizeIndex(-1);
  }, [product]);

  useEffect(() => {
    if (selectedSizeIndex >= 0 && sizes[selectedSizeIndex]) {
      const selectedSize = sizes[selectedSizeIndex];
      setCurrentSize({
        ...selectedSize,
        size: selectedSize.size || '',
        description: selectedSize.description || '',
        uniqueFeatures: selectedSize.uniqueFeatures || '',
        productDetails: selectedSize.productDetails || '',
        careInstructions: selectedSize.careInstructions || '',
        deliveryReturns: selectedSize.deliveryReturns || '',
        oldPrice: selectedSize.oldPrice || 0,
        price: selectedSize.price || 0,
        stock: selectedSize.stock || 0,
        isLimitedTimeDeal: selectedSize.isLimitedTimeDeal || false,
        dealStartTime: selectedSize.dealStartTime || '',
        dealEndTime: selectedSize.dealEndTime || '',
        dealQuantityLimit: selectedSize.dealQuantityLimit || 0
      });
    } else {
      setCurrentSize({
        size: '',
        description: '',
        uniqueFeatures: '',
        productDetails: '',
        careInstructions: '',
        deliveryReturns: '',
        oldPrice: 0,
        price: 0,
        stock: 0,
        isLimitedTimeDeal: false,
        dealStartTime: '',
        dealEndTime: '',
        dealQuantityLimit: 0
      });
    }
  }, [selectedSizeIndex, sizes]);




  const handleImageUploadSuccess = (url: string) => {
    if (imagePreviews.length < 5) { // Maximum 5 images
      setImagePreviews([...imagePreviews, url]);
      setImageError(imagePreviews.length + 1 < 1 ? 'Please add at least 1 product image' : '');
    }
  };

  const handleImageUploadError = (error: string) => {
    setImageError(error);
  };

  const removeImage = (index: number) => {
    const newImages = imagePreviews.filter((_, i) => i !== index);
    setImagePreviews(newImages);
    setImageError(newImages.length < 1 ? 'Please add at least 1 product image' : '');
  };

  // Image drag-to-reorder (mouse drag on desktop, press-and-hold drag on touch)
  const [draggedImageIndex, setDraggedImageIndex] = useState<number | null>(null);
  const [dragOverImageIndex, setDragOverImageIndex] = useState<number | null>(null);
  const imageGridRef = useRef<HTMLDivElement>(null);
  const touchDragIndexRef = useRef<number | null>(null);
  const touchOverIndexRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);

  const reorderImages = (from: number, to: number) => {
    if (from === to) return;
    setImagePreviews((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const handleImageDragStart = (e: React.DragEvent, index: number) => {
    setDraggedImageIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleImageDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverImageIndex !== index) setDragOverImageIndex(index);
  };

  const handleImageDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedImageIndex !== null) reorderImages(draggedImageIndex, index);
    setDraggedImageIndex(null);
    setDragOverImageIndex(null);
  };

  const handleImageDragEnd = () => {
    setDraggedImageIndex(null);
    setDragOverImageIndex(null);
  };

  const handleImageTouchStart = (e: React.TouchEvent, index: number) => {
    const touch = e.touches[0];
    touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
    // Activate touch drag only after a short hold, so normal scrolling still works
    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = null;
      touchDragIndexRef.current = index;
      touchOverIndexRef.current = index;
      setDraggedImageIndex(index);
      // Haptic cue so the admin knows the drag is active
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(30);
      }
    }, 200);
  };

  const handleImageTouchEnd = () => {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (touchDragIndexRef.current !== null && touchOverIndexRef.current !== null) {
      reorderImages(touchDragIndexRef.current, touchOverIndexRef.current);
    }
    touchDragIndexRef.current = null;
    touchOverIndexRef.current = null;
    touchStartPosRef.current = null;
    setDraggedImageIndex(null);
    setDragOverImageIndex(null);
  };

  useEffect(() => {
    const grid = imageGridRef.current;
    if (!grid) return;

    // Non-passive listener so we can block page scroll while a touch drag is active
    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touchDragIndexRef.current === null) {
        // Fingers jitter a few px during a hold — only treat clear movement
        // before the hold delay elapses as a scroll and cancel the drag
        if (longPressTimerRef.current !== null && touchStartPosRef.current) {
          const dx = touch.clientX - touchStartPosRef.current.x;
          const dy = touch.clientY - touchStartPosRef.current.y;
          if (Math.hypot(dx, dy) > 10) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
          }
        }
        return;
      }
      e.preventDefault();
      const tile = document
        .elementFromPoint(touch.clientX, touch.clientY)
        ?.closest('[data-image-index]') as HTMLElement | null;
      if (tile) {
        const idx = Number(tile.dataset.imageIndex);
        touchOverIndexRef.current = idx;
        setDragOverImageIndex(idx);
      }
    };

    grid.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => grid.removeEventListener('touchmove', handleTouchMove);
  }, []);

  // const handleAddSize = () => {
  //   if (currentSize.size && currentSize.price > 0) {
  //     setSizes([...sizes, currentSize]);
  //     setCurrentSize({
  //       size: '',
  //       description: '',
  //       uniqueFeatures: '',
  //       productDetails: '',
  //       careInstructions: '',
  //       deliveryReturns: '',
  //       oldPrice: 0,
  //       price: 0,
  //       stock: 0,
  //       isLimitedTimeDeal: false,
  //       dealStartTime: '',
  //       dealEndTime: '',
  //       dealQuantityLimit: 0
  //     });
  //   }
  // };

  const handleRemoveSize = (index: number) => {
    setSizes(sizes.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate required fields
    if (!name.trim()) {
      setError('Product name is required');
      return;
    }

    if (price <= 0) {
      setError('Price must be greater than 0');
      return;
    }

    if (stock < 0) {
      setError('Stock cannot be negative');
      return;
    }

    if (isLimitedTimeDeal) {
      if (!dealStartTime || !dealEndTime) {
        setError('Deal start and end times are required for limited time deals');
        return;
      }

      const start = new Date(dealStartTime);
      const end = new Date(dealEndTime);
      const now = new Date();

      if (start < now) {
        setError('Deal start time cannot be in the past');
        return;
      }

      if (end <= start) {
        setError('Deal end time must be after start time');
        return;
      }
    }

    onSave({
      name,
      nickname,
      categoryId,
      subCategoryId,
      oldPrice,
      price,
      stock,
      weeklySales,
      // status,
      images: imagePreviews,
      // Use type assertion since we're only sending the relevant properties
      sizes: sizes.map(size => {
        return {
          ...size,
          dealStartTime: size.dealStartTime ? new Date(size.dealStartTime).toISOString() : undefined,
          dealEndTime: size.dealEndTime ? new Date(size.dealEndTime).toISOString() : undefined,
        };
      }) as any,
      isLimitedTimeDeal,
      isBestSeller,
      isHeroProduct,
      isTrendingBedsheet,
      isTrendingFittedbedsheet,
      isBestsellerBedsheet,
      isBestsellerFittedbedsheet,
      isNewArrival,
      isTop10,
      isTop20,
      isLimitted,
      ratingCount: ratingCount.trim() ? Number(ratingCount) : null,
      ratingStar: ratingStar.trim() ? Number(ratingStar) : null,
      codEligible
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity" aria-hidden="true">
          <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
        </div>

        {/* Increased width from sm:max-w-lg to sm:max-w-4xl */}
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
          {/* Modal Header */}
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Edit Product</h2>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* Modal Content - Scrollable Area */}
          <div className="max-h-[calc(100vh-250px)] overflow-y-auto px-4 sm:px-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Product Name */}
              {/* Product Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-gray-800 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Nickname */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nickname (Optional)
                </label>
                <input
                  type="text"
                  value={nickname || ''}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full px-3 py-2 text-gray-800 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Category Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setSubCategoryId('');
                  }}
                  className="w-full px-3 py-2 text-gray-800 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Subcategory Selection */}
              {categoryId && categories.find(cat => cat.id === categoryId)?.subCategories.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subcategory
                  </label>
                  <select
                    value={subCategoryId}
                    onChange={(e) => setSubCategoryId(e.target.value)}
                    className="w-full px-3 py-2 text-gray-800 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Select a subcategory</option>
                    {categories
                      .find(cat => cat.id === categoryId)
                      ?.subCategories.map((subCategory) => (
                        <option key={subCategory.id} value={subCategory.id}>
                          {subCategory.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rating Count</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={ratingCount}
                    onChange={(e) => setRatingCount(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="e.g. 124"
                    className="w-full px-3 py-2 text-gray-800 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rating Star</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={ratingStar}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9.]/g, '');
                      const normalized = raw.replace(/(\..*)\./g, '$1');
                      setRatingStar(normalized);
                    }}
                    placeholder="e.g. 4.8"
                    className="w-full px-3 py-2 text-gray-800 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center mt-6">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={codEligible}
                      onChange={(e) => setCodEligible(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm font-medium text-gray-700">COD Eligible</span>
                  </label>
                </div>
              </div>

              {/* Product Images */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Product Images</label>
                {imagePreviews.length > 1 && (
                  <p className="text-xs text-gray-500">
                    Hold &amp; drag an image to reorder — the first image is the main product photo.
                  </p>
                )}
                <div ref={imageGridRef} className="grid grid-cols-2 gap-4 mb-4">
                  {imagePreviews.map((image, index) => (
                    <div
                      key={index}
                      data-image-index={index}
                      draggable={imagePreviews.length > 1}
                      onDragStart={(e) => handleImageDragStart(e, index)}
                      onDragOver={(e) => handleImageDragOver(e, index)}
                      onDrop={(e) => handleImageDrop(e, index)}
                      onDragEnd={handleImageDragEnd}
                      onTouchStart={(e) => handleImageTouchStart(e, index)}
                      onTouchEnd={handleImageTouchEnd}
                      onTouchCancel={handleImageTouchEnd}
                      onContextMenu={(e) => e.preventDefault()}
                      style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
                      className={`relative group select-none transition-all duration-150 ${
                        imagePreviews.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''
                      } ${draggedImageIndex === index ? 'opacity-50 scale-95' : ''} ${
                        dragOverImageIndex === index && draggedImageIndex !== null && draggedImageIndex !== index
                          ? 'ring-2 ring-blue-500 ring-offset-2 rounded-lg'
                          : ''
                      }`}
                    >
                      <div className="relative h-40 w-full rounded-lg overflow-hidden">
                        <Image
                          src={image}
                          alt={`Product image ${index + 1}`}
                          fill
                          draggable={false}
                          className="object-cover pointer-events-none"
                        />
                      </div>
                      {index === 0 && (
                        <span className="absolute top-2 left-2 rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow">
                          Main
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                {imagePreviews.length < 5 && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <CloudinaryUpload
                        onUploadSuccess={handleImageUploadSuccess}
                        onUploadError={handleImageUploadError}
                      />

                      <input
                        type="text"
                        placeholder="OR Enter image URL"
                        className="flex-1 ml-10 px-3 py-2 text-gray-700 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const input = e.target as HTMLInputElement;
                            const url = input.value.trim();
                            if (url) {
                              handleImageUploadSuccess(url);
                              input.value = '';
                            }
                          }
                        }}
                      />
                    </div>
                  </div>
                )}
                {imageError && (
                  <p className="text-red-500 text-sm mt-1">{imageError}</p>
                )}
              </div>

              {/* Sizes */}
              <div className="space-y-6 bg-white p-6 rounded-lg shadow-sm text-gray-700">
                <div className="border-b border-gray-200 mb-4">
                  <nav className="-mb-px flex space-x-4 overflow-x-auto scrollbar-hide" aria-label="Sizes">
                    {sizes.map((size, index) => (
                      <button
                        key={index}
                        type="button"  // Add explicit type to prevent form submission
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          // If there are unsaved changes in the current size form, save them first
                          if (selectedSizeIndex >= 0 && currentSize.size) {
                            const updatedSizes = [...sizes];
                            updatedSizes[selectedSizeIndex] = currentSize;
                            setSizes(updatedSizes);
                          }
                          // Then switch to the new size
                          setSelectedSizeIndex(index);
                        }}
                        className={`${selectedSizeIndex === index
                          ? 'border-blue-500 text-blue-600 bg-blue-50'
                          : 'border-transparent text-gray-600 hover:text-gray-800 hover:border-gray-300 hover:bg-gray-50'
                          } whitespace-nowrap py-3 px-4 border-b-2 font-medium text-sm flex items-center transition-colors duration-200`}
                      >
                        {size.size}
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveSize(index);
                            if (selectedSizeIndex === index) setSelectedSizeIndex(-1);
                          }}
                          className="ml-2 text-gray-400 hover:text-red-500 cursor-pointer transition-colors duration-200"
                        >
                          <X className="h-4 w-4" />
                        </span>
                      </button>
                    ))}
                  </nav>
                </div>

                <div className="bg-white border rounded-lg p-6 space-y-6">
                  {selectedSizeIndex >= 0 && (
                    <div className="flex items-center justify-between bg-blue-50 text-blue-700 px-4 py-2 rounded-md">
                      <span className="text-sm font-medium">Editing size: {sizes[selectedSizeIndex].size}</span>
                      <button
                        type="button"  // Add explicit type to prevent form submission
                        onClick={() => setSelectedSizeIndex(-1)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Size *</label>
                      <input
                        type="text"
                        value={currentSize.size}
                        onChange={(e) => setCurrentSize({ ...currentSize, size: e.target.value })}
                        className="p-2 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        placeholder="Enter size (e.g. S, M, L)"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Stock *</label>
                      <input
                        type="number"
                        value={currentSize.stock || ''}
                        onChange={(e) => setCurrentSize({ ...currentSize, stock: Number(e.target.value) })}
                        className="p-2 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        placeholder="Available quantity"
                        required
                        min="0"
                      />
                    </div>


                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Old Price</label>
                      <div className="relative rounded-md shadow-sm">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <span className="text-gray-500 sm:text-sm">₹</span>
                        </div>
                        <input
                          type="number"
                          value={currentSize.oldPrice || ''}
                          onChange={(e) => setCurrentSize({ ...currentSize, oldPrice: Number(e.target.value) })}
                          className="p-2 w-full rounded-md border-gray-300 pl-7 focus:border-blue-500 focus:ring-blue-500 sm:text-sm [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          placeholder="0.00"
                          min="0"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Price *</label>
                      <div className="relative rounded-md shadow-sm">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <span className="text-gray-500 sm:text-sm">₹</span>
                        </div>
                        <input
                          type="number"
                          value={currentSize.price || ''}
                          onChange={(e) => setCurrentSize({ ...currentSize, price: Number(e.target.value) })}
                          className="p-2 w-full rounded-md border-gray-300 pl-7 focus:border-blue-500 focus:ring-blue-500 sm:text-sm [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          placeholder="0.00"
                          required
                          min="0"
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* Increased height for textareas and made them full width */}
                  <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Description</label>
                      <textarea
                        rows={6}
                        value={currentSize.description}
                        onChange={(e) => setCurrentSize({ ...currentSize, description: e.target.value })}
                        className="p-2 resize-none w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        placeholder="description"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Unique Features</label>
                      <textarea
                        rows={6}
                        value={currentSize.uniqueFeatures}
                        onChange={(e) => setCurrentSize({ ...currentSize, uniqueFeatures: e.target.value })}
                        className="p-2 resize-none w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        placeholder="Unique Features"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Product Details</label>
                      <textarea
                        rows={6}
                        value={currentSize.productDetails}
                        onChange={(e) => setCurrentSize({ ...currentSize, productDetails: e.target.value })}
                        className="p-2 resize-none w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        placeholder="Product Details"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Care Instructions</label>
                      <textarea
                        rows={4}
                        value={currentSize.careInstructions}
                        onChange={(e) => setCurrentSize({ ...currentSize, careInstructions: e.target.value })}
                        className="p-2 resize-none w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        placeholder="Care Instructions"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Delivery & Returns</label>
                      <textarea
                        rows={4}
                        value={currentSize.deliveryReturns}
                        onChange={(e) => setCurrentSize({ ...currentSize, deliveryReturns: e.target.value })}
                        className="p-2 resize-none w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        placeholder="Delivery & Returns"
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        id="sizeIsLimitedTimeDeal"
                        checked={currentSize.isLimitedTimeDeal}
                        onChange={(e) => setCurrentSize({ ...currentSize, isLimitedTimeDeal: e.target.checked })}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded transition-colors duration-200"
                      />
                      <label htmlFor="sizeIsLimitedTimeDeal" className="text-sm font-medium text-gray-700 cursor-pointer">
                        Limited Time Deal
                      </label>
                    </div>

                    {currentSize.isLimitedTimeDeal && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-gray-50 rounded-lg">
                        <div className="space-y-2">
                          <label className="block text-sm font-medium text-gray-700">Deal Start Time *</label>
                          <input
                            type="datetime-local"
                            value={currentSize.dealStartTime}
                            onChange={(e) => setCurrentSize({ ...currentSize, dealStartTime: e.target.value })}
                            className="w-full p-2 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                            required={currentSize.isLimitedTimeDeal}
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="block text-sm font-medium text-gray-700">Deal End Time *</label>
                          <input
                            type="datetime-local"
                            value={currentSize.dealEndTime}
                            onChange={(e) => setCurrentSize({ ...currentSize, dealEndTime: e.target.value })}
                            className="w-full p-2 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                            required={currentSize.isLimitedTimeDeal}
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="block text-sm font-medium text-gray-700">Deal Quantity Limit</label>
                          <input
                            type="number"
                            value={currentSize.dealQuantityLimit || ''}
                            onChange={(e) => setCurrentSize({ ...currentSize, dealQuantityLimit: Number(e.target.value) })}
                            className="w-full p-2 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            placeholder="Maximum quantity for deal"
                            min="0"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedSizeIndex >= 0) {
                          const updatedSizes = [...sizes];
                          updatedSizes[selectedSizeIndex] = currentSize;
                          setSizes(updatedSizes);
                          setSelectedSizeIndex(-1);
                        } else {
                          setSizes([...sizes, currentSize]);
                        }
                        setCurrentSize({
                          size: '',
                          description: '',
                          oldPrice: 0,
                          price: 0,
                          stock: 0,
                          isLimitedTimeDeal: false,
                          dealStartTime: '',
                          dealEndTime: '',
                          dealQuantityLimit: 0
                        });
                      }}
                      disabled={!currentSize.size || currentSize.price <= 0}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-300 disabled:cursor-not-allowed transition-colors duration-200"
                    >
                      {selectedSizeIndex >= 0 ? 'Update Size' : 'Add Size'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {/* Weekly Sales */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Weekly Sales
                  </label>
                  <input
                    type="number"
                    value={weeklySales || ''}
                    onChange={(e) => setWeeklySales(Number(e.target.value))}
                    className="w-full px-3 py-2 text-gray-800 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    placeholder="Eg: 32"
                    min="0"
                  />
                </div>

                {/* Best Seller & Hero Product & New Arrival */}
                <div className="flex justify-around ">
                  <div className='mb-4'>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="isBestSeller"
                        checked={isBestSeller}
                        onChange={(e) => setIsBestSeller(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isBestSeller" className="ml-2 text-sm font-medium text-gray-700">
                        Solid Comforters
                      </label>
                    </div>
                    <div className="flex items-center mt-3">
                      <input
                        type="checkbox"
                        id="isNewArrival"
                        checked={isNewArrival}
                        onChange={(e) => setIsNewArrival(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isNewArrival" className="ml-2 text-sm font-medium text-gray-700">
                        Latest Arrivals
                      </label>
                    </div>

                    <div className="flex items-center mt-3">
                      <input
                        type="checkbox"
                        id="isHeroProduct"
                        checked={isHeroProduct}
                        onChange={(e) => setIsHeroProduct(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isHeroProduct" className="ml-2 text-sm font-medium text-gray-700">
                        Hero Product
                      </label>
                    </div>

                    <div className="flex items-center mt-3">
                      <input
                        type="checkbox"
                        id="isTrendingBedsheet"
                        checked={isTrendingBedsheet}
                        onChange={(e) => setIsTrendingBedsheet(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isTrendingBedsheet" className="ml-2 text-sm font-medium text-gray-700">
                        Trending Bedsheet
                      </label>
                    </div>

                    <div className="flex items-center mt-3">
                      <input
                        type="checkbox"
                        id="isTrendingFittedbedsheet"
                        checked={isTrendingFittedbedsheet}
                        onChange={(e) => setIsTrendingFittedbedsheet(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isTrendingFittedbedsheet" className="ml-2 text-sm font-medium text-gray-700">
                        Trending Fitted Bedsheet
                      </label>
                    </div>

                    <div className="flex items-center mt-3">
                      <input
                        type="checkbox"
                        id="isBestsellerBedsheet"
                        checked={isBestsellerBedsheet}
                        onChange={(e) => setIsBestsellerBedsheet(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isBestsellerBedsheet" className="ml-2 text-sm font-medium text-gray-700">
                        Best Seller Bedsheet (closed)
                      </label>
                    </div>

                    <div className="flex items-center mt-3">
                      <input
                        type="checkbox"
                        id="isBestsellerFittedbedsheet"
                        checked={isBestsellerFittedbedsheet}
                        onChange={(e) => setIsBestsellerFittedbedsheet(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isBestsellerFittedbedsheet" className="ml-2 text-sm font-medium text-gray-700">
                        Best Seller Fitted Bedsheet (closed)
                      </label>
                    </div>
                  </div>
                  
                  <div className='mb-4'>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="isTop20"
                        checked={isTop20}
                        onChange={(e) => setIsTop20(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isTop20" className="ml-2 text-sm font-medium text-gray-700">
                        Top 20
                      </label>
                    </div>
                    <div className="flex items-center mt-3">
                      <input
                        type="checkbox"
                        id="isLimitted"
                        checked={isLimitted}
                        onChange={(e) => setIsLimitted(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isLimitted" className="ml-2 text-sm font-medium text-gray-700">
                        Limitted Deal
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Error Message */}
          {error && (
            <div className="px-4 py-2 mb-4 text-sm text-red-700 bg-red-100 rounded-md">
              {error}
            </div>
          )}

          {/* Modal Footer - Fixed at Bottom */}
          <div className="px-1 py-3 sm:px-6">
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 border border-gray-300 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
