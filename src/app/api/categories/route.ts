import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { Category } from '@/models/Category';
import { Product } from '@/models/Product';
import { CATEGORIES, PRODUCTS } from '@/data/mockProducts';
import { STUDIO_CATEGORIES, STUDIO_PRODUCTS } from '@/data/studioCollection';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';

const categorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
  image: z.string().optional(),
  isFeatured: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const db = await connectToDatabase();
    if (db) {
      const adminToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
      const includeUnpublished = Boolean(
        searchParams.get('includeUnpublished') === '1' &&
          adminToken &&
          verifyAdminToken(adminToken)
      );
      const productMatch = includeUnpublished
        ? { status: { $ne: 'archived' as const } }
        : { status: 'published' as const };

      const [categories, counts] = await Promise.all([
        Category.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
        Product.aggregate<{ _id: string; count: number }>([
          { $match: productMatch },
          { $group: { _id: '$categorySlug', count: { $sum: 1 } } },
        ]),
      ]);

      const countMap = new Map(counts.map((c) => [c._id, c.count]));
      return NextResponse.json({
        success: true,
        categories: categories.map((category) => ({
          ...category,
          id: String(category._id),
          itemCount: countMap.get(category.slug) ?? 0,
        })),
      });
    }

    const fallbackProducts = [...STUDIO_PRODUCTS, ...PRODUCTS];
    const fallbackCounts = new Map<string, number>();
    for (const product of fallbackProducts) {
      fallbackCounts.set(product.categorySlug, (fallbackCounts.get(product.categorySlug) ?? 0) + 1);
    }

    const fallbackCategories = [
      ...STUDIO_CATEGORIES.map((category) => ({ ...category, id: category.slug })),
      ...CATEGORIES,
    ].map((category) => ({
      ...category,
      itemCount: fallbackCounts.get(category.slug) ?? 0,
    }));

    return NextResponse.json({ success: true, categories: fallbackCategories });
  } catch (error) {
    console.error('Categories GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const result = categorySchema.safeParse(body);

    if (!result.success) {
      const issue = result.error.issues[0];
      return NextResponse.json(
        { error: issue?.message || 'Invalid category details' },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { error: 'Database not connected. Please set MONGODB_URI in .env' },
        { status: 503 }
      );
    }

    const newCategory = await Category.create(result.data);
    return NextResponse.json({ success: true, category: newCategory }, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      return NextResponse.json({ error: 'A category with this URL slug already exists.' }, { status: 409 });
    }
    console.error('Categories POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    );
  }
}
