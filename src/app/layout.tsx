import './globals.css'
import './styles/phone-input.css'
import { Inter } from 'next/font/google'
import { Providers } from './providers'
import ClientLayout from '@/components/layout/ClientLayout'
import { Metadata } from 'next'
import Script from 'next/script'

const inter = Inter({ subsets: ['latin'] })
const siteUrl = 'https://decorfirst.in'
const seoKeywords = [
  'comforters',
  'comforter sets',
  'fitted bedsheets',
  'elastic fitted bedsheets',
  'double bed comforter',
  'double bed comforter set',
  'premium comforters online',
  'buy comforter online India',
  'fitted bedsheet online',
  'elastic fitted bedsheet for double bed',
  'luxury bedding',
  'DecorFirst comforters',
  'DecorFirst fitted bedsheets',
]

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'DecorFirst',
  url: siteUrl,
  logo: `${siteUrl}/images/brand-logo.png`,
  sameAs: [],
}

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'DecorFirst',
  url: siteUrl,
  potentialAction: {
    '@type': 'SearchAction',
    target: `${siteUrl}/shop?search={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    template: '%s | DecorFirst',
    default: 'Comforters, Comforter Sets & Fitted Bedsheets Online | DecorFirst',
  },
  description: 'Shop premium comforters, comforter sets, fitted bedsheets, elastic fitted bedsheets, and double bed comforters online at DecorFirst.',
  keywords: seoKeywords,
  authors: [{ name: 'DecorFirst' }],
  creator: 'DecorFirst',
  publisher: 'DecorFirst',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'DecorFirst',
    title: 'Comforters, Comforter Sets & Fitted Bedsheets Online | DecorFirst',
    description: 'Buy premium comforters, comforter sets, fitted bedsheets, elastic fitted bedsheets, and double bed comforters from DecorFirst.',
    images: [
      {
        url: '/images/whitefield-banner.jpg',
        width: 1200,
        height: 630,
        alt: 'DecorFirst premium comforter set',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Comforters, Comforter Sets & Fitted Bedsheets Online | DecorFirst',
    description: 'Shop premium comforters, comforter sets, fitted bedsheets, elastic fitted bedsheets, and double bed comforters online.',
    images: ['/images/black-curtains-banner.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [{ url: '/images/brand-logo.png', sizes: '32x32', type: 'image/png' }],
    shortcut: [{ url: '/images/brand-logo.png', sizes: '16x16', type: 'image/png' }],
    apple: [{ url: '/images/brand-logo.png', sizes: '180x180', type: 'image/png' }],
    other: [
      { rel: 'icon', url: '/images/brand-logo.png', sizes: '16x16', type: 'image/png' },
      { rel: 'icon', url: '/images/brand-logo.png', sizes: '32x32', type: 'image/png' },
      {
        rel: 'apple-touch-icon',
        url: '/images/brand-logo.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
       {/* <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${process.env.NEXT_PUBLIC_FB_PIXEL_ID}');
            fbq('track', 'PageView');
          `}
        </Script> */}
        {/* Meta Pixel Code */}
        <Script id="meta-pixel" strategy="afterInteractive">
            {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${process.env.NEXT_PUBLIC_FB_PIXEL_ID}');
              fbq('track', 'PageView');
            `}
          </Script>
          <noscript
              dangerouslySetInnerHTML={{
                __html: `<img height="1" width="1" style="display:none"
                src="https://www.facebook.com/tr?id=${process.env.NEXT_PUBLIC_FB_PIXEL_ID}&ev=PageView&noscript=1" />`,
              }}
            />
        {/* End Meta Pixel Code */}

        
      </head>
      <body className={inter.className}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([organizationJsonLd, websiteJsonLd]),
          }}
        />
        {/* GA4 Script Loading - afterInteractive, send_page_view disabled for manual control */}
        {/* Do not hardcode GA ID; uses NEXT_PUBLIC_GA_ID */}
        {/* External gtag.js */}
        {process.env.NEXT_PUBLIC_GA_ID && (
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}
            strategy="afterInteractive"
          />
        )}
        {/* Init and config */}
        <Script id="ga-init" strategy="afterInteractive">
          {`
            (function(){
              if (typeof window === 'undefined' || !('${process.env.NEXT_PUBLIC_GA_ID}' || '').length) return;
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);} window.gtag = window.gtag || gtag;
              gtag('js', new Date());
              gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}', { send_page_view: false });
            })();
          `}
        </Script>
        <Providers>
          <ClientLayout>{children}</ClientLayout>
        </Providers>
      </body>
    </html>
  )
}
