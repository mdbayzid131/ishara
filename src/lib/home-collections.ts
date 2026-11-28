import type { Product } from '@/types';

export function selectHomeCollections(products: Product[]) {
  const visible = products.filter((product) => !product.status || product.status === 'published');
  const previews = visible.filter((product) => product.badge === 'Studio preview');
  const available = visible.filter((product) => product.badge !== 'Studio preview' && product.totalStock > 0 && (!product.hasVariants || product.variants.some((variant) => variant.stock > 0)));
  const collection = available.length ? available.slice(0, 6) : previews.slice(0, 6);
  const selectedIds = new Set(collection.map((product) => product.id));
  const secondary = (previews.length && available.length ? previews : available.length ? available : previews).filter((product) => !selectedIds.has(product.id)).slice(0, 4);
  return { collection, secondary, previewOnly: available.length === 0, secondaryPreview: secondary.length > 0 && secondary.every((product) => product.badge === 'Studio preview') };
}
