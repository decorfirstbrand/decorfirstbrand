import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { generateSlug, generateUniqueSlug } from './slug-utils';

const prisma = new PrismaClient();

interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq?: string;
  priority?: number;
}

async function generateSitemap() {
  console.log('Generating dynamic sitemap...');
  
  // Use localhost for development, production URL for production
  const isDev = process.env.NODE_ENV === 'development';
  const baseUrl = isDev 
    ? 'http://localhost:3000' 
    : (process.env.SITE_URL || 'https://decorfirst.in');
  
  const entries: SitemapEntry[] = [];
  
  // Add static pages
  const staticPages = [
    '',
    '/about',
    '/contact',
    '/faq',
    '/privacy-policy',
    '/return-policy',
    '/shipping-policy',
    '/terms-conditions',
    '/shop',
    '/bulk-orders',
    '/login',
    '/register',
    '/guest-checkout',
    '/order-confirmation',
    '/verify-slug'
  ];
  
  staticPages.forEach(page => {
    entries.push({
      loc: `${baseUrl}${page}`,
      lastmod: new Date().toISOString(),
      changefreq: 'daily',
      priority: page === '' ? 1.0 : 0.8
    });
  });
  
  try {
    // Fetch all categories
    console.log('Fetching categories...');
    const categories = await prisma.category.findMany({
      where: { status: 'Active' },
      include: {
        subCategories: {
          where: { status: 'Active' }
        }
      }
    });
    
    // Add category pages
    categories.forEach(category => {
      const categorySlug = generateSlug(category.name);
      entries.push({
        loc: `${baseUrl}/shop/${categorySlug}`,
        lastmod: new Date().toISOString(),
        changefreq: 'weekly',
        priority: 0.7
      });
      
      // Add subcategory pages
      category.subCategories.forEach(subCategory => {
        const subCategorySlug = generateSlug(subCategory.name);
        entries.push({
          loc: `${baseUrl}/shop/${categorySlug}/${subCategorySlug}`,
          lastmod: new Date().toISOString(),
          changefreq: 'weekly',
          priority: 0.6
        });
      });
    });
    
    // Fetch all products
    console.log('Fetching products...');
    const products = await prisma.product.findMany({
      where: { status: 'active' },
      include: {
        category: true,
        subCategory: true
      }
    });
    
    // Add product pages
    products.forEach(product => {
      const productSlug = generateUniqueSlug(product.name, product.id);
      entries.push({
        loc: `${baseUrl}/product/${productSlug}`,
        lastmod: product.updatedAt.toISOString(),
        changefreq: 'weekly',
        priority: 0.9
      });
    });
    
    // Generate sitemap XML
    const sitemapXml = generateSitemapXml(entries);
    
    // Write main sitemap to public directory
    const sitemapPath = path.join(process.cwd(), 'public', 'sitemap.xml');
    fs.writeFileSync(sitemapPath, sitemapXml);
    
    console.log(`Sitemap generated successfully with ${entries.length} entries`);
    console.log(`Sitemap saved to: ${sitemapPath}`);
    
  } catch (error) {
    console.error('Error generating sitemap:', error);
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * Generate sitemap XML from entries
 */
function generateSitemapXml(entries: SitemapEntry[]): string {
  const xmlHeader = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;
  
  const xmlUrls = entries.map(entry => {
    let urlXml = `  <url>\n    <loc>${entry.loc}</loc>`;
    
    if (entry.lastmod) {
      urlXml += `\n    <lastmod>${entry.lastmod}</lastmod>`;
    }
    
    if (entry.changefreq) {
      urlXml += `\n    <changefreq>${entry.changefreq}</changefreq>`;
    }
    
    if (entry.priority !== undefined) {
      urlXml += `\n    <priority>${entry.priority.toFixed(1)}</priority>`;
    }
    
    urlXml += '\n  </url>';
    return urlXml;
  }).join('\n');
  
  const xmlFooter = '\n</urlset>';
  
  return xmlHeader + '\n' + xmlUrls + xmlFooter;
}

// Run the sitemap generation
generateSitemap().catch(error => {
  console.error('Error running sitemap generation:', error);
  process.exit(1);
});