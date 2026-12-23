import type { Metadata } from 'next'

function titleCaseSlug(slug: string) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function generateMetadata(
  { params }: { params: { category: string; subcategory: string } }
): Metadata {
  const category = titleCaseSlug(params.category)
  const subcategory = titleCaseSlug(params.subcategory)
  const isComforter = params.category.includes('comforter')
  const isFittedBedsheet = params.category.includes('fitted')

  const title = isComforter
    ? `${subcategory} Comforters & Comforter Sets Online`
    : isFittedBedsheet
      ? `${subcategory} Fitted Bedsheets & Elastic Fitted Bedsheets`
      : `${subcategory} ${category} Online`

  const description = isComforter
    ? `Shop ${subcategory.toLowerCase()} comforters, comforter sets, and double bed comforters from DecorFirst.`
    : isFittedBedsheet
      ? `Buy ${subcategory.toLowerCase()} fitted bedsheets and elastic fitted bedsheets from DecorFirst.`
      : `Shop ${subcategory.toLowerCase()} ${category.toLowerCase()} online at DecorFirst.`

  return {
    title,
    description,
    keywords: [
      `${subcategory.toLowerCase()} ${category.toLowerCase()}`,
      'comforters',
      'comforter sets',
      'fitted bedsheets',
      'elastic fitted bedsheets',
      'double bed comforter',
    ],
    alternates: {
      canonical: `/shop/${params.category}/${params.subcategory}`,
    },
    openGraph: {
      title: `${title} | DecorFirst`,
      description,
      url: `/shop/${params.category}/${params.subcategory}`,
      type: 'website',
    },
  }
}

export default function SubcategoryLayout({ children }: { children: React.ReactNode }) {
  return children
}
