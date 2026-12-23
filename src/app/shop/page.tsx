"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Filter, Grid, List, X, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import Preloader from '@/components/ui/preloader';

// Lazy load components
const ProductCard = dynamic(() => import('@/components/shop/ProductCard'), {
  loading: () => <div className="animate-pulse bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl h-80 w-full shadow-sm"></div>
});

const Filters = dynamic(() => import('@/components/shop/Filters'), {
  ssr: false
});

interface Product {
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
  sizes: { size: string; stock: number; price: number }[];
  category: {
    id: string;
    name: string;
  };
  subCategory?: {
    id: string;
    name: string;
  };
}

const PRODUCTS_PER_PAGE = 60;

function ShopContent() {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('newest');
  const [priceRange, setPriceRange] = useState({ min: 0, max: 100000 });
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const searchParams = useSearchParams();

  // Get search query from URL on component mount
  useEffect(() => {
    const search = searchParams.get('search');
    const category = searchParams.get('category');
    const subcategory = searchParams.get('subcategory');

    if (search) {
      setSearchQuery(search);
    }
    if (category) {
      setSelectedCategories([category]);
      if (!subcategory) {
        setSelectedSubcategories([]);
      }
    } else {
      setSelectedCategories([]);
    }
    if (subcategory) {
      setSelectedSubcategories([subcategory]);
    } else {
      setSelectedSubcategories([]);
    }
  }, [searchParams]);

  // Record category/subcategory views from URL params
  useEffect(() => {
    const category = searchParams.get('category');
    const subcategory = searchParams.get('subcategory');
    (async () => {
      try {
        const { trackEvent } = await import('@/lib/analytics');
        if (category && !subcategory) {
          trackEvent('category_view', { categoryId: category });
        }
        if (category && subcategory) {
          trackEvent('subcategory_view', { categoryId: category, subCategoryId: subcategory });
        }
      } catch {}
    })();
  }, [searchParams]);

  // Debounced effect for filters and pagination
  useEffect(() => {
    const debounceTimeout = setTimeout(async () => {
      try {
        setLoading(true);
        const queryParams = new URLSearchParams({
          page: currentPage.toString(),
          limit: PRODUCTS_PER_PAGE.toString(),
          sortBy,
        });

        let endpoint = '/api/products/all';
        
        if (selectedCategories.length > 0 || selectedSubcategories.length > 0 || searchQuery || priceRange.min > 0 || priceRange.max < 100000) {
          endpoint = '/api/products';
          queryParams.append('minPrice', priceRange.min.toString());
          queryParams.append('maxPrice', priceRange.max.toString());
          
          if (searchQuery) {
            queryParams.append('search', searchQuery);
          }

          if (selectedCategories.length > 0) {
            queryParams.append('categories', selectedCategories.join(','));
          }

          if (selectedSubcategories.length > 0) {
            queryParams.append('subcategories', selectedSubcategories.join(','));
          }
        }

        const response = await fetch(`${endpoint}?${queryParams}`);
        const data = await response.json();

        if (!response.ok) throw new Error(data.error);

        setProducts(data.products || []);
        setTotalPages(data.totalPages || 1);
      } catch (error) {
        console.error('Error fetching products:', error);
        setProducts([]);
        setTotalPages(0);
      } finally {
        setLoading(false);
      }
    }, 500);

    return () => clearTimeout(debounceTimeout);
  }, [currentPage, sortBy, priceRange.min, priceRange.max, selectedCategories, selectedSubcategories, searchQuery]);

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePriceChange = (min: number, max: number) => {
    setPriceRange({ min, max });
    setCurrentPage(1);
  };

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(c => c !== categoryId)
        : [...prev, categoryId]
    );
    setCurrentPage(1);
  };

  const handleSubcategoryChange = (subcategoryId: string) => {
    setSelectedSubcategories(prev =>
      prev.includes(subcategoryId)
        ? prev.filter(s => s !== subcategoryId)
        : [...prev, subcategoryId]
    );
    setCurrentPage(1);
  };

  const handleClearAll = () => {
    setPriceRange({ min: 0, max: 100000 });
    setSelectedCategories([]);
    setSelectedSubcategories([]);
    setCurrentPage(1);
  };

  const getPaginationRange = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];
    let l;

    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
        range.push(i);
      }
    }

    range.forEach((i) => {
      if (l) {
        if (i - l === 2) {
          rangeWithDots.push(l + 1);
        } else if (i - l !== 1) {
          rangeWithDots.push('...');
        }
      }
      rangeWithDots.push(i);
      l = i;
    });

    return rangeWithDots;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-12">
        {/* Hero Header Section */}
        <div className="relative mb-6 sm:mb-12 mt-4 sm:mt-8">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5 rounded-2xl sm:rounded-3xl blur-3xl"></div>
          <div className="relative backdrop-blur-sm bg-white/80 rounded-2xl sm:rounded-3xl shadow-xl border border-gray-100 p-4 sm:p-8 lg:p-12">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 sm:gap-6">
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-center gap-2 sm:gap-3">
                  <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600 animate-pulse" />
                  <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent">
                    {searchQuery ? `"${searchQuery}"` : 'Our Collection'}
                  </h1>
                </div>
                <p className="text-sm sm:text-lg text-gray-600 max-w-2xl">
                  {searchQuery 
                    ? `Showing ${products.length} results for your search` 
                    : 'Discover premium quality products curated just for you'}
                </p>
              </div>
              
              {/* View & Sort Controls */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full lg:w-auto">
                <div className="flex items-center gap-2 sm:gap-3 bg-gray-50 p-1.5 sm:p-2 rounded-xl border border-gray-200">
                  <span className="text-xs sm:text-sm font-medium text-gray-700 pl-1 sm:pl-2">View:</span>
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 sm:p-3 rounded-lg transition-all duration-300 ${
                      viewMode === 'grid' 
                        ? 'bg-gradient-to-br from-gray-900 to-gray-700 text-white shadow-lg scale-105' 
                        : 'bg-white text-gray-600 hover:bg-gray-100 hover:scale-105'
                    }`}
                  >
                    <Grid size={16} className="sm:w-5 sm:h-5" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 sm:p-3 rounded-lg transition-all duration-300 ${
                      viewMode === 'list' 
                        ? 'bg-gradient-to-br from-gray-900 to-gray-700 text-white shadow-lg scale-105' 
                        : 'bg-white text-gray-600 hover:bg-gray-100 hover:scale-105'
                    }`}
                  >
                    <List size={16} className="sm:w-5 sm:h-5" />
                  </button>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 bg-gray-50 p-1.5 sm:p-2 rounded-xl border border-gray-200">
                  <label htmlFor="sort" className="text-xs sm:text-sm font-medium text-gray-700 pl-1 sm:pl-2">
                    Sort:
                  </label>
                  <select
                    id="sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-white border-0 rounded-lg py-1.5 sm:py-2.5 px-2 sm:px-4 text-sm text-gray-900 font-medium focus:ring-2 focus:ring-blue-500 cursor-pointer hover:bg-gray-50 transition-all"
                  >
                    <option value="newest">Newest First</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Top Rated</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-col lg:flex-row gap-4 sm:gap-8">
          {/* Mobile Filter Button */}
          <button
            onClick={() => setIsMobileFiltersOpen(true)}
            className="lg:hidden w-full py-3 sm:py-4 px-4 sm:px-6 bg-gradient-to-r from-gray-900 to-gray-700 text-white rounded-xl sm:rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2 sm:gap-3 font-medium hover:scale-[1.02] active:scale-[0.98] text-sm sm:text-base"
          >
            <Filter size={20} />
            Show Filters
          </button>

          {/* Filters Sidebar - Desktop */}
          <aside className="hidden lg:block w-80 flex-shrink-0">
            <div className="sticky top-6 bg-white rounded-2xl shadow-xl border border-gray-100 p-6 backdrop-blur-sm bg-white/90">
              <Filters
                priceRange={priceRange}
                selectedCategories={selectedCategories}
                selectedSubcategories={selectedSubcategories}
                onPriceChange={handlePriceChange}
                onCategoryChange={handleCategoryChange}
                onSubcategoryChange={handleSubcategoryChange}
                onClearAll={handleClearAll}
              />
            </div>
          </aside>

          {/* Mobile Filters Overlay */}
          {isMobileFiltersOpen && (
            <>
              <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 lg:hidden"
                onClick={() => setIsMobileFiltersOpen(false)}
              />
              <div className="fixed inset-y-0 left-0 max-w-sm w-full bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-out lg:hidden overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-5 flex items-center justify-between z-10">
                  <h2 className="text-xl font-bold text-gray-900">Filters</h2>
                  <button
                    onClick={() => setIsMobileFiltersOpen(false)}
                    className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                  >
                    <X className="w-6 h-6 text-gray-600" />
                  </button>
                </div>
                <div className="p-6">
                  <Filters
                    priceRange={priceRange}
                    selectedCategories={selectedCategories}
                    selectedSubcategories={selectedSubcategories}
                    onPriceChange={handlePriceChange}
                    onCategoryChange={handleCategoryChange}
                    onSubcategoryChange={handleSubcategoryChange}
                    onClearAll={handleClearAll}
                  />
                </div>
              </div>
            </>
          )}

          {/* Products Grid */}
          <main className="flex-1 min-w-0">
            {loading ? (
              <Preloader />
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 px-4">
                <div className="w-32 h-32 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6">
                  <Sparkles className="w-16 h-16 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">No Products Found</h3>
                <p className="text-gray-600 text-center max-w-md mb-6">
                  We couldn't find any products matching your criteria. Try adjusting your filters.
                </p>
                <button
                  onClick={handleClearAll}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-medium hover:shadow-lg transition-all hover:scale-105"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className={`grid gap-6 sm:gap-8 ${
                  viewMode === 'grid' 
                    ? 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1'
                }`}>
                  {products.map((product, index) => (
                    <div
                      key={product.id}
                      className="animate-fadeIn"
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <ProductCard
                        product={product}
                        isLimitted={product.isLimitted}
                        viewMode={viewMode}
                        fullWidth={true}
                      />
                    </div>
                  ))}
                </div>

                {/* Premium Pagination */}
                {totalPages > 1 && (
                  <div className="mt-16 flex justify-center">
                    <nav className="flex items-center gap-2 bg-white rounded-2xl shadow-lg border border-gray-100 p-3">
                      <button
                        onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        className={`p-3 rounded-xl transition-all ${
                          currentPage === 1
                            ? 'text-gray-300 cursor-not-allowed'
                            : 'text-gray-700 hover:bg-gray-100 hover:scale-110'
                        }`}
                      >
                        <ChevronLeft size={20} />
                      </button>

                      {getPaginationRange().map((page, index) => (
                        page === '...' ? (
                          <span key={`dots-${index}`} className="px-4 py-3 text-gray-400">
                            •••
                          </span>
                        ) : (
                          <button
                            key={page}
                            onClick={() => handlePageChange(page as number)}
                            className={`min-w-[48px] h-12 rounded-xl font-medium transition-all ${
                              currentPage === page
                                ? 'bg-gradient-to-br from-gray-900 to-gray-700 text-white shadow-lg scale-110'
                                : 'text-gray-700 hover:bg-gray-50 hover:scale-105'
                            }`}
                          >
                            {page}
                          </button>
                        )
                      ))}

                      <button
                        onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                        className={`p-3 rounded-xl transition-all ${
                          currentPage === totalPages
                            ? 'text-gray-300 cursor-not-allowed'
                            : 'text-gray-700 hover:bg-gray-100 hover:scale-110'
                        }`}
                      >
                        <ChevronRight size={20} />
                      </button>
                    </nav>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Layout showMobileNav>
      <Suspense fallback={<Preloader />}>
        <ShopContent />
      </Suspense>
    </Layout>
  );
}
