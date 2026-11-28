import { cache } from 'react';
import { connectToDatabase } from '@/lib/db/connect';
import { Product as ProductModel } from '@/models/Product';
import type { Product } from '@/types';
import { PRODUCTS } from '@/data/mockProducts';
import { STUDIO_PRODUCTS } from '@/data/studioCollection';

export const getPublishedProduct = cache(async (slug: string): Promise<Product | null> => {
  const cleanSlug = slug.toLowerCase().trim();
  const db = await connectToDatabase();
  if (!db) return [...STUDIO_PRODUCTS, ...PRODUCTS].find((product) => product.slug === cleanSlug) || null;
  const product = await ProductModel.findOne({ slug: cleanSlug, status: 'published' }).lean();
  if (!product) return null;
  return JSON.parse(JSON.stringify({ ...product, id: String(product._id), variants: product.variants.map((variant) => ({ ...variant, id: variant.sku })) }));
});
