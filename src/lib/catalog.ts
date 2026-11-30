import { connectToDatabase } from '@/lib/db/connect';
import { Product as ProductModel } from '@/models/Product';
import { Category as CategoryModel } from '@/models/Category';
import { PRODUCTS, CATEGORIES } from '@/data/mockProducts';
import type { Product, Category } from '@/types';
import { STUDIO_PRODUCTS, STUDIO_CATEGORIES } from '@/data/studioCollection';

export async function getHomeCatalog(): Promise<{ products: Product[]; categories: Category[] }> {
  const db = await connectToDatabase();
  if (!db) {
    const fallbackProducts = [...STUDIO_PRODUCTS, ...PRODUCTS];
    const counts = new Map<string, number>();
    for (const product of fallbackProducts) {
      counts.set(product.categorySlug, (counts.get(product.categorySlug) ?? 0) + 1);
    }
    return {
      products: fallbackProducts,
      categories: [
        ...STUDIO_CATEGORIES.map((category) => ({ ...category, id: category.slug, itemCount: 0 })),
        ...CATEGORIES,
      ].map((category) => ({ ...category, itemCount: counts.get(category.slug) ?? 0 })),
    };
  }

  const [available, previews, categories, counts] = await Promise.all([
    ProductModel.find({
      status: 'published',
      badge: { $ne: 'Studio preview' },
      totalStock: { $gt: 0 },
      $or: [{ hasVariants: false }, { 'variants.stock': { $gt: 0 } }],
    })
      .sort({ isFeatured: -1, salesCount: -1, _id: 1 })
      .limit(12)
      .lean(),
    ProductModel.find({ status: 'published', badge: 'Studio preview' })
      .sort({ isFeatured: -1, _id: 1 })
      .limit(6)
      .lean(),
    CategoryModel.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
    ProductModel.aggregate<{ _id: string; count: number }>([
      { $match: { status: 'published' } },
      { $group: { _id: '$categorySlug', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id, c.count]));
  return JSON.parse(
    JSON.stringify({
      products: [...available, ...previews].map((product) => ({
        ...product,
        id: String(product._id),
        variants: product.variants.map((variant) => ({ ...variant, id: variant.sku })),
      })),
      categories: categories.map((category) => ({
        ...category,
        id: String(category._id),
        itemCount: countMap.get(category.slug) ?? 0,
      })),
    })
  );
}
