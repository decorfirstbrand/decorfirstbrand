'use client';

import Link from 'next/link';
import { ShoppingCart, User, Search, Menu, X, ChevronDown } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import AnnouncementBar from './AnnouncementBar';
import Image from 'next/image';
import CategoryMenu, { useCategories } from '../ui/CategoryMenu';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';

// Single source for the main navigation. The desktop nav and the mobile nav bar both render
// from this list; the `categories` entry becomes the Categories dropdown.
type NavItem = { type: 'link'; href: string; label: string } | { type: 'categories' };

const NAV_ITEMS: NavItem[] = [
  { type: 'link', href: '/', label: 'Home' },
  { type: 'link', href: '/shop/comforters', label: 'Comforters' },
  { type: 'link', href: '/shop/bedsheets', label: 'Bedsheets' },
  { type: 'categories' },
  { type: 'link', href: '/orders', label: 'Track Order' },
];


interface HeaderProps {
  onMobileMenuClick: () => void;
  /** Show the horizontal nav bar under the logo on mobile (hidden from md up). */
  showMobileNav?: boolean;
}

export default function Header({ onMobileMenuClick, showMobileNav = false }: HeaderProps) {
  const pathname = usePathname();
  const [isMobileCategoriesOpen, setIsMobileCategoriesOpen] = useState(false);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const categories = useCategories();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);
  const { cartCount } = useCart();
  const { data: session } = useSession();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/shop?search=${encodeURIComponent(searchQuery.trim())}`;
    }
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };

    if (isSearchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSearchOpen]);

  // Close the mobile categories panel on outside tap
  useEffect(() => {
    if (!isMobileCategoriesOpen) return;
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (mobileNavRef.current && !mobileNavRef.current.contains(event.target as Node)) {
        setIsMobileCategoriesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isMobileCategoriesOpen]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname?.startsWith(`${href}/`);

  // Add keyboard event listener for ESC key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };

    if (isSearchOpen) {
      window.addEventListener('keydown', handleEsc);
    }

    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isSearchOpen]);

  const handleCartClick = () => {
    // If user is not logged in, redirect to guest checkout if cart has items
    if (!session && cartCount > 0) {
      window.location.href = '/guest-checkout';
    } else {
      window.location.href = '/cart';
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white backdrop-blur-md shadow-sm">
      <AnnouncementBar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Mobile menu button */}
          <div className="flex md:hidden">
            <button
              type="button"
              onClick={onMobileMenuClick}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-gray-500"
            >
              <span className="sr-only">Open main menu</span>
              <Menu className="block h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          {/* Logo */}
          <div className="flex-shrink-0">
            <Link
              href="/"
              className="text-xl font-bold text-gray-900 hover:text-gray-700 transition-colors duration-200"
            >
              {/* DecorFirst */}
              <Image
                src="/images/brand-logo.png"
                alt="DecorFirst Logo"
                width={90}
                height={80}
                className="flex items-center justify-center"
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-8">
            {/* <div className="relative group">
              <button className="relative text-gray-700 hover:text-gray-900 transition-colors duration-200 py-2 group">
                <span>Categories</span>
                <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gray-900 transform origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100" />
              </button>
              <div className="absolute top-full left-0 w-48 py-2 bg-white rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="relative group/item hover:bg-gray-50">
                  <Link
                    href="/shop/bedsheets"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors duration-200 flex items-center justify-between"
                  >
                    <span>Bedsheets</span>
                    <ChevronDown className="w-4 h-4 -rotate-90" />
                  </Link>
                  <div className="absolute left-full top-0 w-48 py-2 bg-white rounded-lg shadow-lg opacity-0 invisible group-hover/item:opacity-100 group-hover/item:visible transition-all duration-200">
                    <Link href="/shop/bedsheets/single" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Single Bed</Link>
                    <Link href="/shop/bedsheets/double" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Double Bed</Link>
                    <Link href="/shop/bedsheets/king" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">King Size</Link>
                  </div>
                </div>
                <div className="relative group/item hover:bg-gray-50">
                  <Link
                    href="/shop/comforters"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors duration-200 flex items-center justify-between"
                  >
                    <span>Comfort</span>
                    <ChevronDown className="w-4 h-4 -rotate-90" />
                  </Link>
                  <div className="absolute left-full top-0 w-48 py-2 bg-white rounded-lg shadow-lg opacity-0 invisible group-hover/item:opacity-100 group-hover/item:visible transition-all duration-200">
                    <Link href="/shop/comforters/winter" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Winter</Link>
                    <Link href="/shop/comforters/summer" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Summer</Link>
                    <Link href="/shop/comforters/allseason" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">All Season</Link>
                  </div>
                </div>
                <div className="relative group/item hover:bg-gray-50">
                  <Link
                    href="/shop/blankets"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors duration-200 flex items-center justify-between"
                  >
                    <span>Blankets</span>
                    <ChevronDown className="w-4 h-4 -rotate-90" />
                  </Link>
                  <div className="absolute left-full top-0 w-48 py-2 bg-white rounded-lg shadow-lg opacity-0 invisible group-hover/item:opacity-100 group-hover/item:visible transition-all duration-200">
                    <Link href="/shop/blankets/cotton" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Cotton</Link>
                    <Link href="/shop/blankets/wool" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Wool</Link>
                    <Link href="/shop/blankets/fleece" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Fleece</Link>
                  </div>
                </div>
              </div>
            </div> */}

            {NAV_ITEMS.map((item) =>
              item.type === 'categories' ? (
                <div key="categories" className="py-2"><CategoryMenu /></div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className="relative text-gray-700 hover:text-gray-900 transition-colors duration-200 py-2 group"
                >
                  {item.label}
                  <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gray-900 transform origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100" />
                </Link>
              )
            )}
          </nav>

          {/* Right side icons */}
          <div className="flex items-center space-x-6">
            <button
              onClick={() => setIsSearchOpen(true)}
              title="Search Products"
              className="relative p-2 pb-0 text-gray-700 hover:text-gray-900 transition-colors duration-200 group"
            >
              <span className="relative z-10 inline-block">
                <Search className="h-5 w-5" />
              </span>
              <span className="absolute inset-0 w-full h-full rounded-full bg-gray-100 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            </button>

            <Link
              href="/cart"
              title="My Cart"
              className="relative p-2 pb-0 text-gray-700 hover:text-gray-900 transition-colors duration-200 group"
              onClick={(e) => {
                e.preventDefault();
                handleCartClick();
              }}
            >
              <span className="relative z-10 inline-block">
                <ShoppingCart className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 bg-green-500 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center transform translate-z-0">
                  {cartCount}
                </span>
              </span>
              <span className="absolute inset-0 w-full h-full rounded-full bg-gray-100 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            </Link>
            <Link
              href="/account"
              className="relative p-2 pb-0 text-gray-700 hover:text-gray-900 transition-colors duration-200 group hidden md:block"
              title="Profile"
            >
              <span className="relative z-10 inline-block" >
                <User className="h-5 w-5"  />
              </span>
              <span className="absolute inset-0 w-full h-full rounded-full bg-gray-100 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Bar: same items as the desktop nav, scrolls sideways if they overflow */}
      {showMobileNav && (
        <div ref={mobileNavRef} className="md:hidden relative border-t border-gray-100 bg-white">
          <nav
            aria-label="Main"
            className="flex items-center gap-2 overflow-x-auto whitespace-nowrap px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {NAV_ITEMS.map((item) => {
              if (item.type === 'categories') {
                return (
                  <button
                    key="categories"
                    type="button"
                    onClick={() => setIsMobileCategoriesOpen((open) => !open)}
                    aria-expanded={isMobileCategoriesOpen}
                    className={`inline-flex flex-shrink-0 items-center gap-1 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                      isMobileCategoriesOpen
                        ? 'border-gray-900 bg-gray-900 text-white'
                        : 'border-gray-200 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    Categories
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${isMobileCategoriesOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                );
              }
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex-shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                    active
                      ? 'border-gray-900 bg-gray-900 text-white'
                      : 'border-gray-200 text-gray-700 hover:border-gray-400'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Categories panel (outside the scroll row so it isn't clipped) */}
          <AnimatePresence>
            {isMobileCategoriesOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="absolute left-0 right-0 top-full max-h-[60vh] overflow-y-auto border-t border-gray-100 bg-white shadow-lg"
              >
                {categories.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-gray-500">Loading categories...</p>
                ) : (
                  <ul className="py-2">
                    {categories.map((category) => (
                      <li key={category.id}>
                        <a
                          href={`/shop/${category.slug}`}
                          className="block px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
                        >
                          {category.name}
                        </a>
                        {category.subCategories.length > 0 && (
                          <div className="flex flex-wrap gap-2 px-4 pb-2">
                            {category.subCategories.map((sub) => (
                              <a
                                key={sub.id}
                                href={`/shop/${category.slug}/${sub.slug}`}
                                className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700 hover:bg-gray-200"
                              >
                                {sub.name}
                              </a>
                            ))}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Search Overlay */}
      <AnimatePresence>
        {isSearchOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 z-50"
            />
            <motion.div
              ref={searchRef}
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="fixed top-0 left-0 right-0 bg-white shadow-lg z-50 p-4"
            >
              <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSearch} className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search for products..."
                    className="w-full pl-12 pr-12 py-3 border-2 text-gray-900 border-gray-200 rounded-lg focus:outline-none focus:border-gray-900 transition-colors duration-200"
                    autoFocus
                  />
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <button
                    type="button"
                    onClick={() => setIsSearchOpen(false)}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </form>
                <div className="mt-4 text-sm text-gray-500">
                  Press ESC to close
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
