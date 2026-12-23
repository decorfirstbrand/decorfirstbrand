"use client";

import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function SubcategoryPage() {
  const params = useParams();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSubcategoryBySlug = async () => {
      try {
        // Fetch all categories to find the one matching the slug
        const response = await fetch('/api/categories');
        const data = await response.json();
        
        if (data.success && data.categories) {
          // Find category by slug
          const category = data.categories.find((cat: any) => cat.slug === params.category);
          
          if (category) {
            // Find subcategory by slug within the category
            const subcategory = category.subCategories.find((sub: any) => sub.slug === params.subcategory);
            
            if (subcategory) {
              // Redirect to the shop page with both category and subcategory IDs as query parameters
              router.replace(`/shop?category=${category.id}&subcategory=${subcategory.id}`);
            } else {
              // If subcategory not found, redirect to category page
              router.replace(`/shop?category=${category.id}`);
            }
          } else {
            // If category not found, redirect to shop page
            router.replace('/shop');
          }
        } else {
          // If API call fails, redirect to shop page
          router.replace('/shop');
        }
      } catch (error) {
        console.error('Error fetching subcategory:', error);
        router.replace('/shop');
      } finally {
        setIsLoading(false);
      }
    };

    if (params.category && params.subcategory) {
      fetchSubcategoryBySlug();
    } else {
      router.replace('/shop');
    }
  }, [params.category, params.subcategory, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return null; // This page won't render anything as it immediately redirects
}