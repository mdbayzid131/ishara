import type { ProductVariant } from '@/types';

export const VARIANT_SIZE_PRESETS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'] as const;

export const STANDARD_SIZE_SET = ['S', 'M', 'L', 'XL'] as const;

export function formatSizeSkuSuffix(size: string): string {
  const cleaned = size
    .trim()
    .toUpperCase()
    .replace(/\bFREE\s*SIZE\b/, 'FREE')
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'OPT';
}

export function cleanSizeAttributes(
  size: string,
  existing?: Record<string, string | undefined>
): Record<string, string> {
  const next: Record<string, string> = {};
  if (existing) {
    for (const [key, value] of Object.entries(existing)) {
      if (key !== 'color' && key !== 'colorHex' && key !== 'size' && value) {
        next[key] = value;
      }
    }
  }
  if (size.trim()) {
    next.size = size.trim();
  }
  return next;
}

export function extractVariantSizes(variants: ProductVariant[] = []): string[] {
  const sizes: string[] = [];
  const seen = new Set<string>();

  for (const variant of variants) {
    const raw = variant.attributes?.size?.trim() || variant.name?.trim() || '';
    if (!raw) continue;
    const key = raw.toUpperCase();
    if (!seen.has(key)) {
      seen.add(key);
      sizes.push(raw);
    }
  }

  return sizes;
}
