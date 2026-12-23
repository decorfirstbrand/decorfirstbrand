import { Metadata } from 'next';
import prisma from '@/lib/prisma';
import { generateSlug } from '@/utils/slug';

interface ProductMetadata {
  id: string;
  name: string;
  description?: string;
  images: string[];
  price: number;
  oldPrice?: number;
  category: {
    name: string;
  };
  subCategory?: {
    name: string;
  };
  reviews: Array<{ rating: number }>;
}

function calculateAverageRating(reviews: Array<{ rating: number }>) {
  if (!reviews.length) return null;
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
}

export async function generateMetadata(
  { params }: { params: { id: string } }
): Promise<Metadata> {
  const productId = params.id.match(/[a-fA-F0-9]{24}$/)?.[0] || params.id;

  // Fetch product data
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      category: true,
      subCategory: true,
      reviews: {
        select: { rating: true }
      }
    }
  }) as ProductMetadata | null;

  if (!product) {
    return {
      title: 'Product Not Found - DecorFirst',
      description: 'The requested product could not be found.'
    };
  }

  const averageRating = calculateAverageRating(product.reviews);
  const productPrice = product.price.toFixed(2);
  const productName = product.name;
  const brandName = 'DecorFirst';
  const productUrl = `https://decorfirst.in/product/${generateSlug(productName)}-${product.id}`;
  const productImage = product.images[0] || '';
  const categoryName = product.category.name.toLowerCase();
  const beddingKeywords = [
    productName,
    product.category.name,
    product.subCategory?.name,
    categoryName.includes('comforter') ? 'comforters' : null,
    categoryName.includes('comforter') ? 'comforter sets' : null,
    categoryName.includes('comforter') ? 'double bed comforter' : null,
    categoryName.includes('fitted') ? 'fitted bedsheets' : null,
    categoryName.includes('fitted') ? 'elastic fitted bedsheets' : null,
  ].filter(Boolean) as string[];
  
  // Construct breadcrumb structure
  const breadcrumb = [
    { name: brandName, item: 'https://decorfirst.in' },
    { name: product.category.name, item: `https://decorfirst.in/shop?category=${product.category.name}` },
    ...(product.subCategory ? [{ name: product.subCategory.name, item: `https://decorfirst.in/shop?subcategory=${product.subCategory.name}` }] : []),
    { name: productName, item: productUrl }
  ];

  // Construct JSON-LD structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: productName,
    description: product.description,
    image: product.images,
    brand: {
      '@type': 'Brand',
      name: brandName
    },
    offers: {
      '@type': 'Offer',
      price: productPrice,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url: productUrl
    },
    ...(averageRating && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: averageRating.toFixed(1),
        reviewCount: product.reviews.length
      }
    }),
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumb.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: item.item
      }))
    }
  };

  return {
    title: `${productName} Online - ${brandName}`,
    description: product.description || `Buy ${productName} online from ${brandName}. Explore premium ${product.category.name.toLowerCase()} for everyday comfort.`,
    keywords: beddingKeywords,
    openGraph: {
      title: `${productName} - ${brandName}`,
      description: product.description,
      images: [{
        url: productImage,
        width: 1200,
        height: 630,
        alt: productName
      }],
      type: "website",
      url: productUrl,
      siteName: brandName
    },
    twitter: {
      card: 'summary_large_image',
      title: `${productName} - ${brandName}`,
      description: product.description,
      images: [productImage]
    },
    alternates: {
      canonical: productUrl,
      types: {
        'application/ld+json': JSON.stringify(jsonLd)
      }
    },
    other: {
      'price': productPrice,
      'currency': 'INR'
    },
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1
    },
    verification: {
      google: 'your-google-verification-code',
    }
  };
}
