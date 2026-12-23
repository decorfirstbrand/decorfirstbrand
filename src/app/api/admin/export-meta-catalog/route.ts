import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import * as XLSX from 'xlsx';

const SITE_URL = 'https://decorfirst.in';
const BRAND = 'DecorFirst';

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.role || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await prisma.$connect();

    const products = await prisma.product.findMany({
      where: { status: 'active' },
      include: { category: true, subCategory: true, sizes: true },
      orderBy: { createdAt: 'desc' },
    });

    const rows: Record<string, string | number>[] = [];

    for (const product of products) {
      const productUrl = `${SITE_URL}/product/${generateSlug(product.name)}-${product.id}`;
      const imageLink = product.images?.[0] ?? '';
      const availability = product.stock > 0 ? 'in stock' : 'out of stock';
      const description =
        product.sizes?.[0]?.productDetails ||
        product.sizes?.[0]?.description ||
        product.name;

      if (product.sizes && product.sizes.length > 1) {
        // Multiple sizes → one row per size, grouped by item_group_id
        for (const size of product.sizes) {
          const sizeAvailability = size.stock > 0 ? 'in stock' : 'out of stock';
          rows.push({
            id: `${product.id}_${size.id}`,
            title: product.name,
            description:
              size.productDetails || size.description || description,
            availability: sizeAvailability,
            condition: 'new',
            price: `${size.price}.00 INR`,
            link: productUrl,
            image_link: imageLink,
            brand: BRAND,
            google_product_category: 'Home & Garden > Linens & Bedding',
            fb_product_category: '',
            quantity_to_sell_on_facebook: size.stock,
            sale_price: size.oldPrice ? `${size.oldPrice}.00 INR` : '',
            sale_price_effective_date: '',
            item_group_id: product.id,
            gender: '',
            color: '',
            size: size.size,
            age_group: '',
            material: '',
            pattern: '',
            shipping: '',
            shipping_weight: '',
            offer_disclaimer: '',
            offer_disclaimer_url: '',
            'video[0].url': '',
            'video[0].tag[0]': '',
            gtin: '',
            'product_tags[0]': product.category?.name ?? '',
            'product_tags[1]': product.subCategory?.name ?? '',
            'style[0]': '',
          });
        }
      } else {
        // Single size or no sizes
        const size = product.sizes?.[0];
        rows.push({
          id: product.id,
          title: product.name,
          description,
          availability,
          condition: 'new',
          price: `${size?.price ?? product.price}.00 INR`,
          link: productUrl,
          image_link: imageLink,
          brand: BRAND,
          google_product_category: 'Home & Garden > Linens & Bedding',
          fb_product_category: '',
          quantity_to_sell_on_facebook: size?.stock ?? product.stock,
          sale_price: size?.oldPrice ? `${size.oldPrice}.00 INR` : '',
          sale_price_effective_date: '',
          item_group_id: '',
          gender: '',
          color: '',
          size: size?.size ?? '',
          age_group: '',
          material: '',
          pattern: '',
          shipping: '',
          shipping_weight: '',
          offer_disclaimer: '',
          offer_disclaimer_url: '',
          'video[0].url': '',
          'video[0].tag[0]': '',
          gtin: '',
          'product_tags[0]': product.category?.name ?? '',
          'product_tags[1]': product.subCategory?.name ?? '',
          'style[0]': '',
        });
      }
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Products');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="meta_catalog_${new Date().toISOString().split('T')[0]}.xlsx"`,
      },
    });
  } catch (error) {
    console.error('Error exporting meta catalog:', error);
    return NextResponse.json({ error: 'Failed to export catalog' }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}
