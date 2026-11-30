import { z } from 'zod';
import type { Product } from '@/types';

const schema = z.object({
  category: z.string().max(100).default('all'),
  status: z.enum(['all', 'published', 'draft', 'archived']).default('all'),
  q: z.string().trim().max(200).default(''),
  sort: z.enum(['featured', 'price-asc', 'price-desc', 'bestseller', 'rating']).default('featured'),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  maxPrice: z.coerce.number().finite().min(0).optional(),
});

export function parseProductQuery(params: URLSearchParams) {
  return schema.safeParse(Object.fromEntries(['category', 'status', 'q', 'sort', 'page', 'limit', 'maxPrice'].flatMap((key) => params.has(key) ? [[key, params.get(key)]] : [])));
}

export type ProductQuery = z.infer<typeof schema>;
export function productFilter(query: ProductQuery, includeUnpublished = false): Record<string, unknown> {
  const filter: Record<string, unknown> = includeUnpublished
    ? query.status !== 'all'
      ? { status: query.status }
      : {}
    : { status: 'published' };
  if (query.category !== 'all' && query.category) filter.categorySlug = query.category;
  if (query.maxPrice !== undefined) filter.basePrice = { $lte: query.maxPrice };
  if (query.q) {
    const literal = query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = ['title', 'description', 'shortDescription', 'category', 'categorySlug'].map((field) => ({ [field]: { $regex: literal, $options: 'i' } }));
  }
  return filter;
}

export function productSort(sort: ProductQuery['sort']): Record<string, 1 | -1> {
  const options: Record<string, 1 | -1> = sort === 'price-asc' ? { basePrice: 1 } : sort === 'price-desc' ? { basePrice: -1 } : sort === 'bestseller' ? { salesCount: -1 } : sort === 'rating' ? { rating: -1, reviewsCount: -1 } : { isFeatured: -1, createdAt: -1 };
  return { ...options, _id: 1 };
}

export function paginateProducts(products: Product[], query: ProductQuery) {
  const text = query.q.toLowerCase();
  const matching = products.filter((product) => (!product.status || product.status === 'published') && (!query.category || query.category === 'all' || product.categorySlug === query.category) && (query.maxPrice === undefined || product.basePrice <= query.maxPrice) && (!text || [product.title, product.description, product.shortDescription, product.category, product.categorySlug].some((value) => value?.toLowerCase().includes(text))));
  matching.sort((a, b) => {
    const difference = query.sort === 'price-asc' ? a.basePrice - b.basePrice : query.sort === 'price-desc' ? b.basePrice - a.basePrice : query.sort === 'bestseller' ? b.salesCount - a.salesCount : query.sort === 'rating' ? b.rating - a.rating || b.reviewsCount - a.reviewsCount : Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    return difference || a.id.localeCompare(b.id);
  });
  const total = matching.length;
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const page = Math.min(query.page, totalPages);
  return { products: matching.slice((page - 1) * query.limit, page * query.limit), total, page, totalPages };
}
