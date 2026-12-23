'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Award, ChevronRight, PackageCheck, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { Playfair_Display } from 'next/font/google';
import Header from '@/components/layout/Header';
import MobileMenu from '@/components/layout/MobileMenu';
import { useState, useEffect, useMemo } from 'react';
import Footer from '@/components/layout/Footer';
import SubCategoryModal from '@/components/ui/SubCategoryModal';
import ProductCard from '@/components/shop/ProductCard';
import CustomerReviews from '@/components/CustomerReviews';
import HeroProductsSection from '@/components/HeroProductsSection';

const playfair = Playfair_Display({ subsets: ['latin'], display: 'swap' });

interface FeaturedReview {
  id: string;
  userName: string;
  userImage: string;
  rating: number;
  text: string;
  media: Array<{
    id: string;
    url: string;
    type: string;
  }>;
}

interface Banner {
  id: string;
  imageUrl: string;
  title?: string;
  redirectUrl?: string;
  bannerType?: string;
  status?: string;
  isStatic?: boolean;
}

interface HomeProduct {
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
  sizes: { size: string; stock: number; price: number; oldPrice?: number }[];
  codEligible?: boolean;
  category: {
    name: string;
  };
  subCategory?: {
    name: string;
  };
}

interface CategoryResponseItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  status: string;
  slug: string;
  subCategories: Array<{
    id: string;
    name: string;
    description: string;
    slug: string;
  }>;
}

interface CategorySection {
  id: string;
  name: string;
  slug: string;
  products: HomeProduct[];
}

// import CustomerStories from '@/components/CustomerStories';
import FeatureVideos from '@/components/FeatureVideos';

const shopNowButtonClasses =
  'group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-stone-950/90 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white shadow-xl ring-1 ring-white/30 backdrop-blur-sm transition-all duration-500 hover:bg-white hover:text-stone-950 sm:gap-3 sm:px-8 sm:py-4 sm:text-sm';

const marqueePhrases = [
  'Free Shipping Across India',
  'Premium Quality Fabrics',
  'Easy Returns',
  'Cash on Delivery Available',
];

const trustHighlights = [
  {
    icon: Award,
    title: 'Premium Quality',
    text: 'Finest fabrics, crafted to last',
  },
  {
    icon: Truck,
    title: 'Fast Dispatch',
    text: 'Quick delivery across India',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Payments',
    text: '100% safe & encrypted checkout',
  },
  {
    icon: PackageCheck,
    title: 'Easy Returns',
    text: 'Hassle-free return policy',
  },
];

export default function Home() {
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isSubCategoryModalOpen, setIsSubCategoryModalOpen] = useState(false);
  const [currentHeroBanner, setCurrentHeroBanner] = useState(0);
  const [currentSecondBanner, setCurrentSecondBanner] = useState(0);
  const [loading, setLoading] = useState(true);
  const [newArrivals, setNewArrivals] = useState<HomeProduct[]>([]);
  const [newArrivalsLoading, setNewArrivalsLoading] = useState(true);
  const [featuredReviews, setFeaturedReviews] = useState<FeaturedReview[]>([]);
  const [heroBanners, setHeroBanners] = useState<Banner[]>([]);
  const [secondBanners, setSecondBanners] = useState<Banner[]>([]);
  const [heroProducts, setHeroProducts] = useState<HomeProduct[]>([]);
  const [heroProductsLoading, setHeroProductsLoading] = useState(true);



  // Static banners - always show instantly
const staticBanners = useMemo(() => [
  {
    id: 'static-banner-1',
    imageUrl: '/images/cotton-stars-banner.png',
    title: 'Welcome to DecorFirst',
    redirectUrl: '/shop/bedsheets',
    isStatic: true
  },
  {
    id: 'static-banner-2',
    imageUrl: '/images/digital-blue-banner.png',
    title: 'Explore Collections',
    redirectUrl: '/shop/comforters',
    isStatic: true
  },
  {
    id: 'static-banner-3',
    imageUrl: '/images/cotton-whitefield-banner.png',
    title: 'Explore Collections',
    redirectUrl: '/shop/comforters',
    isStatic: true
  }
], []);

// Combine static banners with API banners
const allBanners = useMemo(() => (loading && heroBanners.length === 0
  ? staticBanners  // Show both static banners while loading
  : [...staticBanners, ...heroBanners]), [heroBanners, loading, staticBanners]); // Static banners + API banners after loading



  useEffect(() => {
    const fetchFeaturedReviews = async () => {
      try {
        const response = await fetch('/api/reviews/featured');
        const data = await response.json();
        if (data.success) {
          setFeaturedReviews(data.reviews);
        }
      } catch (error) {
        console.error('Error fetching featured reviews:', error);
      }
    };

    fetchFeaturedReviews();
  }, []);

  useEffect(() => {
    const fbq = (window as Window & { fbq?: (...args: unknown[]) => void }).fbq;
    if (fbq) {
      fbq('trackCustom', 'HomePageVisit');
    }
  }, []);


  useEffect(() => {
    const fetchNewArrivals = async () => {
      try {
        const response = await fetch('/api/products/new-arrivals');
        const data = await response.json();
        setNewArrivals(data.products || []);
      } catch (error) {
        console.error('Error fetching new arrivals:', error);
      } finally {
        setNewArrivalsLoading(false);
      }
    };

    const fetchHeroProducts = async () => {
      try {
        const response = await fetch('/api/products/hero-products');
        const data = await response.json();
        setHeroProducts(data.products || []);
      } catch (error) {
        console.error('Error fetching hero products:', error);
      } finally {
        setHeroProductsLoading(false);
      }
    };

    fetchNewArrivals();
    fetchHeroProducts();
  }, []);


  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const response = await fetch('/api/banners');
        const data = await response.json();
        if (data.success) {
          const active = data.banners.filter((banner: Banner) => banner.status === 'active');

          setHeroBanners(active.filter((b: Banner) => b.bannerType === 'Hero' || !b.bannerType));
          setSecondBanners(active.filter((b: Banner) => b.bannerType === 'SecondBanner'));

        }
      } catch (error) {
        console.error('Error fetching banners:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBanners();
  }, []);

  useEffect(() => {
  if (allBanners.length === 0) return;

  const currentBannerData = allBanners[currentHeroBanner];
  const isGif = currentBannerData?.imageUrl?.toString().toLowerCase().endsWith('.gif');
  const interval = isGif ? 10000 : 3000;

  const timer = setInterval(() => {
    setCurrentHeroBanner((prev) => {
      const nextIndex = prev + 1;
      // For desktop, skip by 2 since we show 2 at a time
      const increment = window.innerWidth >= 1024 ? 2 : 1;
      return nextIndex >= allBanners.length ? 0 : (prev + increment) % allBanners.length;
    });
  }, interval);

  return () => clearInterval(timer);
}, [allBanners, currentHeroBanner]); // Changed dependency from allBanners.length to allBanners

  useEffect(() => {
    if (secondBanners.length === 0) return;

    const currentBannerData = secondBanners[currentSecondBanner];
    const isGif = currentBannerData?.imageUrl?.toLowerCase().endsWith('.gif');
    const interval = isGif ? 20000 : 5000;

    const timer = setInterval(() => {
      setCurrentSecondBanner((prev) => (prev + 1) % secondBanners.length);
    }, interval);

    return () => clearInterval(timer);
  }, [secondBanners, currentSecondBanner]);

  const [categories, setCategories] = useState<CategoryResponseItem[]>([]);
  const [categorySections, setCategorySections] = useState<CategorySection[]>([]);
  const [categorySectionsLoading, setCategorySectionsLoading] = useState(true);

  const [categorySubcategories, setCategorySubcategories] = useState<Record<string, Array<{
    id: string;
    name: string;
    description: string;
    slug: string;
  }>>>({});

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        // Add a timestamp parameter to prevent caching
        const timestamp = new Date().getTime();
        const response = await fetch(`/api/categories?t=${timestamp}`);
        const data = await response.json();
        if (data.success) {
          const activeCategories = data.categories.filter((category: CategoryResponseItem) => category.status === 'Active');
          setCategories(activeCategories);

          // Create a map of category name to subcategories with slug
          const subCategoriesMap = activeCategories.reduce<Record<string, CategoryResponseItem['subCategories']>>((acc, category) => {
            acc[category.name] = category.subCategories.map((subCategory) => ({
              ...subCategory,
              slug: subCategory.name.toLowerCase().replace(/\s+/g, '-')
            }));
            return acc;
          }, {});
          setCategorySubcategories(subCategoriesMap);
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchCategorySections = async () => {
      try {
        const response = await fetch('/api/products/category-sections');
        const data = await response.json();
        if (data.success) {
          setCategorySections(data.sections || []);
        }
      } catch (error) {
        console.error('Error fetching category sections:', error);
      } finally {
        setCategorySectionsLoading(false);
      }
    };

    fetchCategorySections();
  }, []);

  const handleCategoryClick = (categoryName: string) => {
    const category = categories.find(cat => cat.name === categoryName);
    if (category && category.subCategories.length > 0) {
      setSelectedCategory(categoryName);
      setIsSubCategoryModalOpen(true);
    } else if (category) {
      router.push(`/shop?category=${encodeURIComponent(category.id)}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#fdfcfa]">
      <Header onMobileMenuClick={() => setIsMobileMenuOpen(true)} showMobileNav />
      <MobileMenu isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />


      <section className="relative w-full overflow-hidden">
      {/* Banner Carousel Section - First & Clear */}

      {/* Mobile/Tablet View - Single Banner Carousel */}
      <div className="block lg:hidden relative w-full h-[598px] md:h-[550px] overflow-hidden flex justify-center pt-[8rem] md:pt-20 object-cover mb-4">
        {loading && heroBanners.length === 0 ? (
          /* Show only static banner while loading */
          <div className="relative w-full h-full">
            <div className="absolute inset-0 w-full h-full flex items-center justify-center">
              <Image
                src={staticBanners[0].imageUrl}
                alt={staticBanners[0].title}
                fill
                priority={true}
                loading="eager"
                sizes="100vw"
                className="object-cover"
              />
            </div>

            {/* Soft bottom vignette for legibility */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/40 to-transparent" />

            {/* Shop Now Button */}
            <div className="absolute right-3 sm:right-12 bottom-3 sm:bottom-8 z-10">
              <Link href={staticBanners[0].redirectUrl}>
                <button className={shopNowButtonClasses}>
                  <span className="relative z-10">Shop Now</span>
                  <svg className="w-3 h-3 sm:w-5 sm:h-5 relative z-10 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                  </svg>
                </button>
              </Link>
            </div>
          </div>
        ) : (
          /* Show all banners (static first + API banners) */
          <div className="relative w-full h-full">
            {allBanners.map((banner, index) => (
              <div
                key={banner.id}
                className={`absolute inset-0 transition-opacity duration-1000 ${index === currentHeroBanner ? 'opacity-100' : 'opacity-0'}`}
              >
                <div className="absolute inset-0 w-full h-full flex items-center justify-center">
                  <Image
                    src={banner.imageUrl}
                    alt={banner.title || 'Banner image'}
                    fill
                    priority={index === 0}
                    loading={index === 0 ? "eager" : "lazy"}
                    sizes="100vw"
                    className="object-cover"
                    onError={(e) => {
                      if (!banner.isStatic) {
                        console.error('Error loading banner image:', e);
                        const target = e.target as HTMLImageElement;
                        target.src = '/images/whitefield-banner.jpg';
                      }
                    }}
                  />
                </div>

                {/* Soft bottom vignette for legibility */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/40 to-transparent" />

                {/* Shop Now Button */}
                <div className="absolute right-3 sm:right-12 bottom-3 sm:bottom-8 z-10">
                  <Link href={banner.redirectUrl || '/shop'}>
                    <button className={shopNowButtonClasses}>
                      <span className="relative z-10">Shop Now</span>
                      <svg className="w-3 h-3 sm:w-5 sm:h-5 relative z-10 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                      </svg>
                      {/* Shimmer effect */}
                      <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></span>
                    </button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Progress Bar Navigation */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10">
          {loading && heroBanners.length === 0 ? (
            /* Show loading progress bar */
            <div className="flex items-center gap-1.5">
              <div className="h-0.5 w-8 bg-white/30 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-white/50 rounded-full animate-pulse"></div>
              </div>
              <div className="h-0.5 w-8 bg-white/30 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-white/50 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
              </div>
              <div className="h-0.5 w-8 bg-white/30 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-white/50 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
              </div>
            </div>
          ) : allBanners.length > 1 ? (
            /* Show progress bars for each banner */
            <div className="flex items-center gap-1.5">
              {allBanners.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentHeroBanner(index)}
                  className="h-0.5 bg-white/30 rounded-full overflow-hidden transition-all duration-300 hover:bg-white/50"
                  style={{ width: index === currentHeroBanner ? '32px' : '24px' }}
                  aria-label={`Go to slide ${index + 1}`}
                >
                  <div
                    className={`h-full bg-white rounded-full transition-all duration-300 ${
                      index === currentHeroBanner ? 'w-full' : 'w-0'
                    }`}
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Desktop View - Two Banners Side by Side */}
      <div className="hidden lg:block relative w-full h-[800px] overflow-hidden mb-4 pt-20">
        {loading && heroBanners.length === 0 ? (
          /* Show loading state for desktop */
          <div className="relative w-full h-full flex gap-1 px-1">
            <div className="relative w-1/2 h-full rounded-2xl overflow-hidden">
              <Image
                src={staticBanners[0].imageUrl}
                alt={staticBanners[0].title}
                fill
                priority={true}
                sizes="50vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/40 to-transparent" />
              <div className="absolute right-8 bottom-8 z-10">
                <Link href={staticBanners[0].redirectUrl}>
                  <button className={shopNowButtonClasses}>
                    <span className="relative z-10">Shop Now</span>
                    <svg className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                    </svg>
                    <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></span>
                  </button>
                </Link>
              </div>
            </div>
            <div className="relative w-1/2 h-full rounded-2xl overflow-hidden">
              <Image
                src={staticBanners[1]?.imageUrl || staticBanners[0].imageUrl}
                alt={staticBanners[1]?.title || staticBanners[0].title}
                fill
                priority={true}
                sizes="50vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/40 to-transparent" />
              <div className="absolute right-8 bottom-8 z-10">
                <Link href={staticBanners[1]?.redirectUrl || staticBanners[0].redirectUrl}>
                  <button className={shopNowButtonClasses}>
                    <span className="relative z-10">Shop Now</span>
                    <svg className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                    </svg>
                    <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></span>
                  </button>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          /* Show banners collage */
          <div className="relative w-full h-full flex gap-4 px-4">
            {/* First Banner */}
            <div className="relative w-1/2 h-full rounded-2xl overflow-hidden">
              {allBanners[currentHeroBanner] && (
                <>
                  <Image
                    src={allBanners[currentHeroBanner].imageUrl}
                    alt={allBanners[currentHeroBanner].title || 'Banner image'}
                    fill
                    priority
                    sizes="50vw"
                    className="object-cover"
                    onError={(e) => {
                      if (!allBanners[currentHeroBanner].isStatic) {
                        console.error('Error loading banner image:', e);
                        const target = e.target as HTMLImageElement;
                        target.src = '/images/whitefield-banner.jpg';
                      }
                    }}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/40 to-transparent" />
                  {/* Shop Now Button for first banner */}
                  <div className="absolute right-8 bottom-8 z-10">
                    <Link href={allBanners[currentHeroBanner]?.redirectUrl || '/shop'}>
                      <button className={shopNowButtonClasses}>
                        <span className="relative z-10">Shop Now</span>
                        <svg className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                        </svg>
                        <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></span>
                      </button>
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Second Banner */}
            <div className="relative w-1/2 h-full rounded-2xl overflow-hidden">
              {allBanners[(currentHeroBanner + 1) % allBanners.length] && (
                <>
                  <Image
                    src={allBanners[(currentHeroBanner + 1) % allBanners.length].imageUrl}
                    alt={allBanners[(currentHeroBanner + 1) % allBanners.length].title || 'Banner image'}
                    fill
                    priority
                    sizes="50vw"
                    className="object-cover"
                    onError={(e) => {
                      if (!allBanners[(currentHeroBanner + 1) % allBanners.length].isStatic) {
                        console.error('Error loading banner image:', e);
                        const target = e.target as HTMLImageElement;
                        target.src = '/images/whitefield-banner.jpg';
                      }
                    }}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/40 to-transparent" />
                  {/* Shop Now Button for second banner */}
                  <div className="absolute right-8 bottom-8 z-10">
                    <Link href={allBanners[(currentHeroBanner + 1) % allBanners.length]?.redirectUrl || '/shop'}>
                      <button className={shopNowButtonClasses}>
                        <span className="relative z-10">Shop Now</span>
                        <svg className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                        </svg>
                        <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></span>
                      </button>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Progress Bar for Desktop */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10">
          {allBanners.length > 1 ? (
            <div className="flex items-center gap-1.5">
              {allBanners.map((_, index) => {
                // For desktop, highlight both current and next banner
                const isActive = index === currentHeroBanner || index === (currentHeroBanner + 1) % allBanners.length;
                return (
                  <button
                    key={index}
                    onClick={() => setCurrentHeroBanner(index)}
                    className="h-0.5 bg-white/30 rounded-full overflow-hidden transition-all duration-300 hover:bg-white/50"
                    style={{ width: isActive ? '32px' : '24px' }}
                    aria-label={`Go to slide ${index + 1}`}
                  >
                    <div
                      className={`h-full bg-white rounded-full transition-all duration-300 ${
                        isActive ? 'w-full' : 'w-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>


      {/* Moving Announcement Bar */}
      <div className="relative w-full overflow-hidden bg-stone-950 py-3.5 shadow-lg">
        {/* Moving Text Container */}
        <div className="relative flex whitespace-nowrap animate-scroll">
          {[0, 1].map((half) => (
            <div key={half} className="flex shrink-0 items-center" aria-hidden={half === 1}>
              {[...Array(3)].map((_, rep) => (
                <div key={rep} className="flex items-center">
                  {marqueePhrases.map((phrase) => (
                    <span key={phrase} className="flex items-center">
                      <span className="text-xs font-medium uppercase tracking-[0.3em] text-stone-100 sm:text-sm">
                        {phrase}
                      </span>
                      <span className="mx-6 text-sm text-[#c9a870] sm:mx-10">✦</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes fadeInLeft {
          from { opacity: 0; transform: translateX(-50px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes fadeInRight {
          from { opacity: 0; transform: translateX(50px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-scroll { animation: scroll 28s linear infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }
      `}</style>
    </section>

      {/* <HeroProductsSection
        heroProducts={heroProducts}
        heroProductsLoading={heroProductsLoading}
      /> */}

      {/* Trust Highlights */}
      <section className="border-b border-stone-200/70 bg-[#faf7f2]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-8 px-4 py-9 sm:px-6 lg:grid-cols-4 lg:px-8">
          {trustHighlights.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:gap-4 sm:text-left">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-stone-200">
                <Icon className="h-5 w-5 text-[#a3835a]" strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-sm font-semibold text-stone-900">{title}</p>
                <p className="mt-0.5 text-xs text-stone-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-b border-stone-100 bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-9 flex flex-col items-center text-center">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#a3835a]">
              <Sparkles className="h-3.5 w-3.5" />
              Curated for every room
            </p>
            <h2 className={`${playfair.className} mt-3 text-3xl text-stone-950 sm:text-4xl`}>Shop by Category</h2>
            <div className="mt-4 h-px w-16 bg-[#c9a870]"></div>
          </div>

          <div className={`grid grid-cols-3 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 ${
            (() => {
              const totalCategories = categories.length;
              const remainderWith6 = totalCategories % 6;
              if (remainderWith6 === 0 || remainderWith6 >= 3) {
                return 'lg:grid-cols-6';
              }
              const remainderWith5 = totalCategories % 5;
              if (remainderWith5 === 0 || remainderWith5 >= 3) {
                return 'lg:grid-cols-5';
              }
              return 'lg:grid-cols-4';
            })()
          }`}>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => handleCategoryClick(category.name)}
                className="group text-center"
              >
                <div className="relative mx-auto aspect-square w-24 overflow-hidden rounded-full bg-[#faf7f2] shadow-sm ring-1 ring-stone-200 transition-all duration-500 group-hover:-translate-y-1 group-hover:shadow-lg group-hover:ring-[#c9a870] sm:w-36 lg:w-40">
                  <Image
                    src={category.imageUrl}
                    alt={category.name}
                    fill
                    sizes="(min-width: 1024px) 160px, (min-width: 640px) 144px, 96px"
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                </div>
                <p className="mt-3.5 text-sm font-semibold leading-snug tracking-wide text-stone-900 transition-colors group-hover:text-[#a3835a] sm:text-base">
                  {category.name}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#fdfcfa] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          {categorySectionsLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {[...Array(10)].map((_, index) => (
                <div key={index} className="h-80 animate-pulse rounded-xl bg-stone-100" />
              ))}
            </div>
          ) : categorySections.length === 0 ? null : (
            <div className="space-y-16">
              {categorySections.map((section) => (
                <div key={section.id}>
                  <div className="mb-6 flex items-end justify-between gap-4 border-b border-stone-200 pb-4">
                    <div>
                      <Link
                        href={`/shop?category=${encodeURIComponent(section.id)}`}
                        className={`${playfair.className} text-2xl text-stone-950 transition-colors hover:text-[#a3835a] sm:text-3xl`}
                      >
                        {section.name}
                      </Link>
                    </div>
                    <Link
                      href={`/shop?category=${encodeURIComponent(section.id)}`}
                      className="group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-900 transition-all duration-300 hover:border-stone-950 hover:bg-stone-950 hover:text-white sm:px-5 sm:py-2.5 sm:text-xs"
                    >
                      View all
                      <ChevronRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {section.products.slice(0, 20).map((product) => (
                      <div key={product.id} className="min-w-0 overflow-hidden rounded-xl border border-stone-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-stone-200 hover:shadow-xl">
                        <ProductCard
                          product={product}
                          size="medium"
                          showAddToCart={true}
                          fullWidth={true}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>


      {/* Best Seller Bedsheets Section */}
      {/* Best Selling Bedsheets Section */}
      {/* Top Selling Bedsheets Section */}
      {/* <BestSellerAndTrending
        products={bestSellerBedsheets}
        bestAndTrendingProductsLoading={bestAndTrendingProductsLoading}
        addingProducts={addingProducts}
        onAddToCart={handleCartButtonClick}
        title="Bedsheets"
      /> */}


      {/* Best Seller Fitted Bedsheets Section */}
      {/* Best Selling Fitted Bedsheets Section */}
      {/* Top Selling Fitted Bedsheets Section */}
      {/* <BestSellerAndTrending
        products={bestSellerFittedBedsheets}
        bestAndTrendingProductsLoading={bestAndTrendingProductsLoading}
        addingProducts={addingProducts}
        onAddToCart={handleCartButtonClick}
        title="Fitted Bedsheets"
      /> */}


      {/* Latest Arrivals Section */}
      <section className="relative overflow-hidden border-y border-stone-200/70 bg-[#faf7f2] px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="mb-8 flex flex-col items-center text-center">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#a3835a]">
              <Sparkles className="h-3.5 w-3.5" />
              Fresh from the loom
            </p>
            <h2 className={`${playfair.className} mt-3 text-3xl text-stone-950 sm:text-4xl`}>
              Latest Arrivals
            </h2>
            <div className="mt-4 h-px w-16 bg-[#c9a870]"></div>
          </div>

          {newArrivalsLoading ? (
            <div className="flex flex-col justify-center items-center h-[450px]">
              <div className="relative mb-6 h-14 w-14">
                <div className="absolute inset-0 rounded-full border-2 border-stone-200"></div>
                <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-stone-900"></div>
              </div>
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-stone-500">Loading new arrivals</p>
            </div>
          ) : newArrivals.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white py-24 text-center">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#faf7f2] ring-1 ring-stone-200">
                <PackageCheck className="h-8 w-8 text-[#a3835a]" strokeWidth={1.5} />
              </div>
              <p className={`${playfair.className} mb-2 text-2xl text-stone-900`}>New arrivals coming soon</p>
              <p className="text-sm text-stone-500">Stay tuned — something beautiful is on its way</p>
            </div>
          ) : (
            <div className="relative group/container">
              <button
                onClick={() => {
                  const container = document.getElementById('newarrivals-scroll');
                  if (container) container.scrollBy({ left: -350, behavior: 'smooth' });
                }}
                className="absolute left-0 top-1/2 z-20 -translate-x-3 -translate-y-1/2 rounded-full bg-white p-3.5 text-stone-800 shadow-lg ring-1 ring-stone-200 transition-all duration-300 hover:bg-stone-950 hover:text-white hover:ring-stone-950 lg:-translate-x-6"
                aria-label="Scroll left"
              >
                <ChevronRight className="w-5 h-5 rotate-180" />
              </button>

              <button
                onClick={() => {
                  const container = document.getElementById('newarrivals-scroll');
                  if (container) container.scrollBy({ left: 350, behavior: 'smooth' });
                }}
                className="absolute right-0 top-1/2 z-20 -translate-y-1/2 translate-x-3 rounded-full bg-white p-3.5 text-stone-800 shadow-lg ring-1 ring-stone-200 transition-all duration-300 hover:bg-stone-950 hover:text-white hover:ring-stone-950 lg:translate-x-6"
                aria-label="Scroll right"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div
                id="newarrivals-scroll"
                className="flex overflow-x-auto scrollbar-hide scroll-smooth gap-6 px-4 py-6"
              >
                {newArrivals.map((product) => (
                  <div key={product.id} className="flex-none">
                    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-stone-200/80 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:ring-[#c9a870]/60">
                      <ProductCard
                        product={product}
                        size="medium"
                        showAddToCart={true}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <style jsx>{`
          .scrollbar-hide::-webkit-scrollbar { display: none; }
          .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        `}</style>
      </section>


      {/* Featured Videos Section */}
      <FeatureVideos />


      {/* Customer Top Review Section */}
      <CustomerReviews reviews={featuredReviews} />


      <SubCategoryModal
        isOpen={isSubCategoryModalOpen}
        onClose={() => setIsSubCategoryModalOpen(false)}
        categoryName={selectedCategory}
        categorySlug={categories.find(cat => cat.name === selectedCategory)?.slug || ''}
        subCategories={categorySubcategories[selectedCategory as keyof typeof categorySubcategories] || []}
      />

      <Footer />
    </div>
  );
}
