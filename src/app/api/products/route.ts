import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { Product } from '@/models/Product';
import { PRODUCTS } from '@/data/mockProducts';
import { STUDIO_PRODUCTS } from '@/data/studioCollection';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';
import { parseProductQuery, productFilter, productSort, paginateProducts } from '@/lib/product-query';

const createProductSchema = z.object({
  title: z.string().min(2),
  slug: z.string().min(2),
  sku: z.string().optional(),
  shortDescription: z.string().optional(),
  description: z.string().optional(),
  category: z.string().min(1),
  categorySlug: z.string().min(1),
  basePrice: z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  images: z.array(z.string()).default([]),
  hasVariants: z.boolean().default(false),
      variants: z
        .array(
          z.object({
            sku: z.string(),
            name: z.string(),
            attributes: z.record(z.string(), z.string()).optional(),
            price: z.number().positive().optional(),
            stock: z.number().min(0),
            image: z.string().optional(),
          })
        )
        .default([]),
  isFeatured: z.boolean().default(false),
  badge: z.string().optional(),
  totalStock: z.number().min(0).default(0),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = parseProductQuery(searchParams);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid catalog filters', details: parsed.error.flatten() }, { status: 400 });
    const query = parsed.data;
    const db = await connectToDatabase();
    if (db) {
      const adminToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
      const includeUnpublished = Boolean(searchParams.get('includeUnpublished') === '1' && adminToken && verifyAdminToken(adminToken));
      const visibility = includeUnpublished ? {} : { status: 'published' as const };
      const filter = productFilter(query, includeUnpublished);
      const [total, catalogTotal, highest] = await Promise.all([
        Product.countDocuments(filter), Product.countDocuments(visibility),
        Product.findOne(visibility).sort({ basePrice: -1 }).select('basePrice').lean(),
      ]);
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      const page = Math.min(query.page, totalPages);
      const products = await Product.find(filter).sort(productSort(query.sort)).skip((page - 1) * query.limit).limit(query.limit).lean();
      return NextResponse.json({ success: true, count: products.length, total, page, totalPages, limit: query.limit, catalogTotal, priceCeiling: Math.max(10000, Math.ceil((highest?.basePrice || 0) / 1000) * 1000), products: products.map((product) => ({ ...product, id: String(product._id), variants: product.variants.map((variant) => ({ ...variant, id: variant.sku })) })) });
    }
    const catalog = [...STUDIO_PRODUCTS, ...PRODUCTS];
    const result = paginateProducts(catalog, query);
    return NextResponse.json({ success: true, ...result, count: result.products.length, limit: query.limit, catalogTotal: catalog.length, priceCeiling: Math.max(10000, ...catalog.map((product) => Math.ceil(product.basePrice / 1000) * 1000)) });
  } catch (error) {
    console.error('Products GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    // Verify admin authentication
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const result = createProductSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: result.error.format() }, { status: 400 });
    }

    const payload = { ...result.data };
    payload.slug = payload.slug.trim().toLowerCase();

    if (payload.compareAtPrice !== undefined && payload.compareAtPrice <= payload.basePrice) {
      return NextResponse.json(
        { error: 'Compare-at price must be greater than the regular price.' },
        { status: 400 }
      );
    }

    if (payload.hasVariants) {
      const cleanedVariants = payload.variants.map((v) => ({
        ...v,
        sku: v.sku.trim(),
        name: v.name.trim(),
      }));
      if (cleanedVariants.length === 0) {
        return NextResponse.json(
          { error: 'Please add at least one variant option, or disable Has Variants.' },
          { status: 400 }
        );
      }
      if (cleanedVariants.some((v) => !v.sku || !v.name)) {
        return NextResponse.json(
          { error: 'Every variant must have both a Name and a SKU.' },
          { status: 400 }
        );
      }
      const skuSet = new Set(cleanedVariants.map((v) => v.sku.toLowerCase()));
      if (skuSet.size !== cleanedVariants.length) {
        return NextResponse.json(
          { error: 'Each variant must have a unique SKU.' },
          { status: 400 }
        );
      }
      payload.variants = cleanedVariants;
      payload.totalStock = cleanedVariants.reduce((sum, v) => sum + (v.stock || 0), 0);
    } else {
      payload.variants = [];
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { error: 'Database not connected. Please set MONGODB_URI in .env' },
        { status: 503 }
      );
    }

    const newProduct = await Product.create(payload);
    return NextResponse.json({ success: true, product: newProduct }, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      return NextResponse.json({ error: 'A product with this URL slug already exists.' }, { status: 409 });
    }
    console.error('Products POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}
