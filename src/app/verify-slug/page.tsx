'use client';

import React, { useState, useEffect } from 'react';
import { generateUniqueSlug } from '@/utils/slug';

export default function VerifySlugPage() {
  const [testResults, setTestResults] = useState<{ name: string; id: string; slug: string }[]>([]);

  useEffect(() => {
    // Sample test data with realistic MongoDB ObjectIds
    const testData = [
      { name: "Men's Cotton T-Shirt", id: "507f1f77bcf86cd799439011" },
      { name: "Women's Summer Dress", id: "507f191e810c19729de860ea" },
      { name: "Kids' Sports Shoes", id: "507f1f77bcf86cd799439012" },
      { name: "Premium Leather Wallet", id: "607f1f77bcf86cd799439013" }
    ];
    
    // Generate slugs for each test product
    const results = testData.map(item => ({
      name: item.name,
      id: item.id,
      slug: generateUniqueSlug(item.name, item.id)
    }));
    
    setTestResults(results);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">Slug Generation Verification</h1>
        
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Implementation Summary</h2>
          <ul className="list-disc pl-5 space-y-2 text-gray-600">
            <li>Updated slug utility to work with full MongoDB ObjectIds (24 characters)</li>
            <li>Modified product API routes to extract actual IDs from slug URLs</li>
            <li>Updated ProductCard components to generate SEO-friendly URLs</li>
            <li>Modified product page to handle slug-based navigation</li>
            <li>Updated reviews API to work with slug URLs</li>
          </ul>
        </div>

        <div className="bg-white shadow rounded-lg overflow-hidden">
          <h2 className="text-xl font-semibold text-gray-800 p-6 pb-4">Generated Slugs</h2>
          
          <div className="border-t border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Generated Slug</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {testResults.map((item, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">{item.id}</td>
                    <td className="px-6 py-4 text-sm text-blue-600 font-medium break-all">
                      {item.slug}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-blue-800 mb-2">URL Format</h3>
          <p className="text-blue-700">
            Product URLs now follow the format: 
            <code className="block bg-white mt-2 p-2 rounded border">
              /product/product-name-507f1f77bcf86cd799439011
            </code>
          </p>
          <p className="mt-3 text-blue-700">
            This provides better SEO as search engines can understand the product name from the URL, 
            while still maintaining uniqueness through the MongoDB ObjectId.
          </p>
        </div>
      </div>
    </div>
  );
}