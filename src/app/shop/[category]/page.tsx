"use client";

import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function CategoryPage() {
  const params = useParams();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchCategoryBySlug = async () => {
      try {
        // Fetch all categories to find the one matching the slug
        const response = await fetch('/api/categories');
        const data = await response.json();
        
        if (data.success && data.categories) {
          // Find category by slug
          const category = data.categories.find((cat: any) => cat.slug === params.category);
          
          if (category) {
            // Redirect to the shop page with the category ID as a query parameter
            router.replace(`/shop?category=${category.id}`);
          } else {
            // If category not found, redirect to shop page
            router.replace('/shop');
          }
        } else {
          // If API call fails, redirect to shop page
          router.replace('/shop');
        }
      } catch (error) {
        console.error('Error fetching category:', error);
        router.replace('/shop');
      } finally {
        setIsLoading(false);
      }
    };

    if (params.category) {
      fetchCategoryBySlug();
    } else {
      router.replace('/shop');
    }
  }, [params.category, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return null; // This page won't render anything as it immediately redirects
}