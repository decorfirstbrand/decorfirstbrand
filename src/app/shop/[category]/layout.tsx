import type { Metadata } from 'next'

const categorySeo: Record<string, { title: string; description: string; keywords: string[] }> = {
  comforters: {
    title: 'Comforters & Comforter Sets Online',
    description: 'Shop DecorFirst comforters, comforter sets, and double bed comforters crafted for soft, all-season comfort.',
    keywords: ['comforters', 'comforter sets', 'double bed comforter', 'double bed comforter set', 'premium comforters online'],
  },
  'fitted-bedsheets': {
    title: 'Fitted Bedsheets & Elastic Fitted Bedsheets Online',
    description: 'Buy fitted bedsheets and elastic fitted bedsheets from DecorFirst for a neat, secure fit on everyday beds.',
    keywords: ['fitted bedsheets', 'elastic fitted bedsheets', 'fitted bedsheet online', 'elastic fitted bedsheet for double bed'],
  },
  bedsheets: {
    title: 'Bedsheets, Fitted Bedsheets & Bedding Online',
    description: 'Explore premium bedsheets, fitted bedsheets, and elastic fitted bedsheets for comfortable everyday sleep.',
    keywords: ['bedsheets', 'fitted bedsheets', 'elastic fitted bedsheets', 'premium bedsheets online'],
  },
  'flat-bedsheets': {
    title: 'Flat Bedsheets & Premium Bedsheet Sets Online',
    description: 'Shop premium flat bedsheets and bedding sets from DecorFirst for soft, stylish bedrooms.',
    keywords: ['flat bedsheets', 'bedsheets', 'premium bedsheets online', 'double bed bedsheet'],
  },
}

function titleCaseSlug(slug: string) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function generateMetadata({ params }: { params: { category: string } }): Metadata {
  const slug = params.category
  const seo = categorySeo[slug] || {
    title: `${titleCaseSlug(slug)} Online`,
    description: `Shop ${titleCaseSlug(slug).toLowerCase()} online at DecorFirst with premium bedding quality and everyday comfort.`,
    keywords: [titleCaseSlug(slug).toLowerCase(), 'DecorFirst bedding', 'premium bedding online'],
  }

  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: {
      canonical: `/shop/${slug}`,
    },
    openGraph: {
      title: `${seo.title} | DecorFirst`,
      description: seo.description,
      url: `/shop/${slug}`,
      type: 'website',
      images: [
        {
          url: slug.includes('comforter') ? '/images/black-comforter-set.png' : '/images/fittedbedsheet.png',
          width: 1200,
          height: 630,
          alt: `${seo.title} at DecorFirst`,
        },
      ],
    },
  }
}

export default function CategoryLayout({ children }: { children: React.ReactNode }) {
  return children
}
