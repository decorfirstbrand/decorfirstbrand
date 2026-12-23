import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Shop Comforters, Comforter Sets & Fitted Bedsheets Online',
  description: 'Explore DecorFirst comforters, comforter sets, fitted bedsheets, elastic fitted bedsheets, and double bed comforters for premium everyday bedding.',
  keywords: [
    'comforters',
    'comforter sets',
    'fitted bedsheets',
    'elastic fitted bedsheets',
    'double bed comforter',
    'double bed comforter set',
    'premium bedding online',
  ],
  alternates: {
    canonical: '/shop',
  },
  openGraph: {
    title: 'Shop Comforters, Comforter Sets & Fitted Bedsheets Online',
    description: 'Buy premium comforters, comforter sets, fitted bedsheets, elastic fitted bedsheets, and double bed comforters at DecorFirst.',
    url: '/shop',
    type: 'website',
    images: [
      {
        url: '/images/black-comforter-set.png',
        width: 1200,
        height: 630,
        alt: 'DecorFirst comforters and fitted bedsheets',
      },
    ],
  },
}

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children
}
