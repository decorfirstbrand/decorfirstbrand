'use client';

import React, { useEffect, useState, useRef } from 'react';
import ProductCard from '@/components/shop/ProductCard';

interface Product {
  id: string;
  name: string;
  price: number;
  oldPrice?: number;
  images: string[];
  rating: number;
  reviewCount?: number;
  description: string;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  isHeroProduct?: boolean;
  isTrendingBedsheet?: boolean;
  isTrendingFittedbedsheet?: boolean;
  isBestsellerBedsheet?: boolean;
  isBestsellerFittedbedsheet?: boolean;
  isLimitted?: boolean;
  stock: number;
  sizes: { size: string; stock: number; price: number; oldPrice?: number }[];
  category: {
    name: string;
  };
  subCategory?: {
    name: string;
  };
}

export default function TopProducts() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopProducts = async () => {
      try {
        const response = await fetch('/api/products/top');
        if (!response.ok) throw new Error('Failed to fetch top products');
        const data = await response.json();
        setProducts(data);
      } catch (error) {
        console.error('Error fetching top products:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTopProducts();
  }, []);

  if (loading) {
    return (
      <section className="py-16 sm:py-4 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Trending</h2>
          <div className="flex justify-center">
            <div className="animate-pulse flex space-x-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="w-[200px] h-[300px] bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
          Trending
        </h2>
        <div className="relative">
          <div ref={scrollContainerRef} className="flex overflow-x-auto scrollbar-hide px-2 scroll-smooth">
            <div className="flex space-x-4 pb-2 mx-auto">
              {products.map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={product} 
                  size="medium"
                  showAddToCart={true}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
