"use client";

import React from 'react';
import Modal from './Modal';
import Link from 'next/link';
import Image from 'next/image';
import { X, FolderOpen, ChevronRight, Sparkles } from 'lucide-react';

interface SubCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
}

interface SubCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryName: string;
  categorySlug: string;
  subCategories: SubCategory[];
}

export default function SubCategoryModal({
  isOpen,
  onClose,
  categoryName,
  categorySlug,
  subCategories,
}: SubCategoryModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="relative bg-gradient-to-br from-white via-blue-50/30 to-purple-50/30 rounded-3xl max-w-5xl w-full max-h-[85vh] overflow-hidden shadow-2xl">
        {/* Decorative Background Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full blur-3xl opacity-30 -z-0"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-indigo-100 to-pink-100 rounded-full blur-3xl opacity-30 -z-0"></div>

        {/* Header Section */}
        <div className="relative z-10 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-4 sm:p-6 lg:p-8">
          <div className="flex items-start sm:items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-2 h-2 bg-yellow-300 rounded-full animate-pulse"></div>
                <span className="text-white/90 text-sm font-medium uppercase tracking-wider">
                  Explore Collection
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white flex items-center gap-2 sm:gap-3 flex-wrap">
                <span className="break-words">{categoryName}</span>
                <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-300 animate-pulse flex-shrink-0" />
              </h3>
              <p className="text-white/80 mt-2 text-xs sm:text-sm lg:text-base">
                Choose from {subCategories.length} amazing subcategories
              </p>
            </div>
            <button
              onClick={onClose}
              className="flex-shrink-0 text-white/80 hover:text-white hover:bg-white/20 rounded-full p-2 sm:p-3 transition-all duration-300 hover:rotate-90 group"
            >
              <X className="w-6 h-6 sm:w-7 sm:h-7" />
            </button>
          </div>
        </div>

        {/* Content Section */}
        <div className="relative z-10 p-4 sm:p-6 lg:p-8 overflow-y-auto max-h-[calc(85vh-180px)] scrollbar-custom">
          {/* Mobile Horizontal Scroll */}
          <div className="block sm:hidden">
            {/* Mobile Navigation Arrows */}
            <div className="relative">
              <button
                onClick={() => {
                  const container = document.querySelector('.subcategory-scroll');
                  if (container) {
                    container.scrollBy({ left: -240, behavior: 'smooth' });
                  }
                }}
                className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 p-2 rounded-full shadow-lg border border-gray-200"
                aria-label="Scroll left"
              >
                <ChevronRight className="w-5 h-5 text-gray-800 rotate-180" />
              </button>

              <button
                onClick={() => {
                  const container = document.querySelector('.subcategory-scroll');
                  if (container) {
                    container.scrollBy({ left: 240, behavior: 'smooth' });
                  }
                }}
                className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 p-2 rounded-full shadow-lg border border-gray-200"
                aria-label="Scroll right"
              >
                <ChevronRight className="w-5 h-5 text-gray-800" />
              </button>
            <div className="subcategory-scroll flex overflow-x-auto gap-4 pb-4 snap-x snap-mandatory scrollbar-hide">
                {subCategories.map((subCategory, index) => (
                <Link
                  key={subCategory.id}
                  href={`/shop/${categorySlug}/${subCategory.slug}`}
                  className="group relative bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-transparent hover:border-indigo-500 transform hover:-translate-y-2 flex-shrink-0 w-[220px] snap-center"
                  onClick={onClose}
                  style={{
                    animation: `slideUp 0.5s ease-out ${index * 0.1}s both`
                  }}
                >
                  {/* Glow Effect on Hover */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl opacity-0 group-hover:opacity-20 blur-xl transition-all duration-500"></div>

                  {/* Image Section */}
                <div className="relative w-full h-40 bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
                      {subCategory.imageUrl ? (
                      <>
                        <Image
                          src={subCategory.imageUrl}
                          alt={subCategory.name}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        {/* Overlay Gradient */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100">
                        <FolderOpen className="w-16 h-16 text-indigo-400 mb-2" />
                        <span className="text-sm text-indigo-600 font-medium">No Image</span>
                      </div>
                    )}

                    {/* Badge */}
                    <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-lg">
                      <span className="text-xs font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                        NEW
                      </span>
                    </div>
                  </div>

                  {/* Content Section */}
                  <div className="relative p-4 bg-white">
                    {/* Category Name */}
                    <h4 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 transition-colors mb-2 line-clamp-1 text-center px-8">
                      {subCategory.name}
                    </h4>

                    {/* Description */}
                    {subCategory.description ? (
                      <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                        {subCategory.description}
                      </p>
                    ) : (
                      <p className="text-sm text-gray-500 mb-4">
                        Explore our collection of {subCategory.name.toLowerCase()}
                      </p>
                    )}

                    {/* Shop Now Button */}
                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      <span className="text-sm font-semibold text-indigo-600 group-hover:text-indigo-700">
                        Shop Now
                      </span>
                      <div className="w-8 h-8 rounded-full bg-indigo-100 group-hover:bg-indigo-600 flex items-center justify-center transition-all duration-300 transform group-hover:translate-x-1">
                        <ChevronRight className="w-5 h-5 text-indigo-600 group-hover:text-white transition-colors" />
                      </div>
                    </div>

                    {/* Decorative Corner */}
                    <div className="absolute bottom-0 right-0 w-20 h-20 bg-gradient-to-tl from-indigo-50 to-transparent rounded-tl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </div>

                  {/* Shine Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transform -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                </Link>
              ))}
            </div>
            {/* Scroll Indicator */}
            {subCategories.length > 1 && (
              <div className="flex justify-center gap-2 mt-2">
                {subCategories.map((_, index) => (
                  <div key={index} className="w-2 h-2 rounded-full bg-indigo-300"></div>
                ))}
              </div>
            )}
          </div>
          </div>

          {/* Desktop Grid Layout */}
          <div className={`hidden sm:grid gap-6 ${
            subCategories.length === 1 
              ? 'grid-cols-1 max-w-md mx-auto' 
              : subCategories.length === 2
              ? 'grid-cols-2 max-w-3xl mx-auto'
              : 'grid-cols-2 lg:grid-cols-3'
          }`}>
            {subCategories.map((subCategory, index) => (
              <Link
                key={subCategory.id}
                href={`/shop/${categorySlug}/${subCategory.slug}`}
                className="group relative bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-transparent hover:border-indigo-500 transform hover:-translate-y-2"
                onClick={onClose}
                style={{
                  animation: `slideUp 0.5s ease-out ${index * 0.1}s both`
                }}
              >
                {/* Glow Effect on Hover */}
                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl opacity-0 group-hover:opacity-20 blur-xl transition-all duration-500"></div>

                {/* Image Section */}
                <div className="relative w-full h-48 sm:h-56 bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
                  {subCategory.imageUrl ? (
                    <>
                      <Image
                        src={subCategory.imageUrl}
                        alt={subCategory.name}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      {/* Overlay Gradient */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100">
                      <FolderOpen className="w-16 h-16 text-indigo-400 mb-2" />
                      <span className="text-sm text-indigo-600 font-medium">No Image</span>
                    </div>
                  )}

                  {/* Badge */}
                  <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-lg">
                    <span className="text-xs font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                      NEW
                    </span>
                  </div>
                </div>

                {/* Content Section */}
                <div className="relative p-5 sm:p-6 bg-white">
                  {/* Category Name */}
                  <h4 className="text-lg sm:text-xl font-bold text-gray-900 group-hover:text-indigo-600 transition-colors mb-2 line-clamp-1">
                    {subCategory.name}
                  </h4>

                  {/* Description */}
                  {subCategory.description ? (
                    <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                      {subCategory.description}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-500 mb-4">
                      Explore our collection of {subCategory.name.toLowerCase()}
                    </p>
                  )}

                  {/* Shop Now Button */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <span className="text-sm font-semibold text-indigo-600 group-hover:text-indigo-700">
                      Shop Now
                    </span>
                    <div className="w-8 h-8 rounded-full bg-indigo-100 group-hover:bg-indigo-600 flex items-center justify-center transition-all duration-300 transform group-hover:translate-x-1">
                      <ChevronRight className="w-5 h-5 text-indigo-600 group-hover:text-white transition-colors" />
                    </div>
                  </div>

                  {/* Decorative Corner */}
                  <div className="absolute bottom-0 right-0 w-20 h-20 bg-gradient-to-tl from-indigo-50 to-transparent rounded-tl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>

                {/* Shine Effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transform -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              </Link>
            ))}
          </div>

          {/* Empty State */}
          {subCategories.length === 0 && (
            <div className="text-center py-16">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 mb-6">
                <FolderOpen className="w-12 h-12 text-gray-400" />
              </div>
              <h4 className="text-xl font-bold text-gray-900 mb-2">No Subcategories Found</h4>
              <p className="text-gray-600">This category doesn't have any subcategories yet.</p>
            </div>
          )}
        </div>

        {/* Footer Helper Text */}
        {subCategories.length > 0 && (
          <div className="relative z-10 bg-gray-50 px-4 sm:px-8 py-4 border-t border-gray-200">
            <p className="text-xs sm:text-sm text-gray-600 text-center">
              💡 <span className="font-medium">Tip:</span> <span className="hidden sm:inline">Click on any subcategory to explore products</span><span className="sm:hidden">Swipe to see more subcategories</span>
            </p>
          </div>
        )}

        {/* Custom Styles */}
        <style jsx>{`
          @keyframes slideUp {
            from {
              opacity: 0;
              transform: translateY(30px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .scrollbar-custom::-webkit-scrollbar {
            width: 8px;
          }

          .scrollbar-custom::-webkit-scrollbar-track {
            background: #f1f1f1;
            border-radius: 10px;
          }

          .scrollbar-custom::-webkit-scrollbar-thumb {
            background: linear-gradient(to bottom, #6366f1, #a855f7);
            border-radius: 10px;
          }

          .scrollbar-custom::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(to bottom, #4f46e5, #9333ea);
          }

          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }

          .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}</style>
      </div>
    </Modal>
  );
}