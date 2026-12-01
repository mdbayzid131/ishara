import type { ProductVariant } from '@/types';

export const VARIANT_SIZE_PRESETS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'] as const;

export const VARIANT_COLOR_PRESETS: { name: string; hex: string }[] = [
  { name: 'Black', hex: '#1F1B1D' },
  { name: 'Ivory', hex: '#F3EDE2' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Burgundy', hex: '#8C3048' },
  { name: 'Red', hex: '#B82937' },
  { name: 'Rose Gold', hex: '#C98A7C' },
  { name: 'Blush Pink', hex: '#E6A8B2' },
  { name: 'Champagne', hex: '#D8C098' },
  { name: 'Gold', hex: '#CFA246' },
  { name: 'Silver', hex: '#B8BDC4' },
  { name: 'Navy', hex: '#23334C' },
  { name: 'Emerald', hex: '#2D6A4F' },
  { name: 'Brown', hex: '#6E473B' },
];

const STANDARD_SIZE_SET = new Set(['XS', 'S', 'M', 'L', 'XL', 'XXL', 'FREE SIZE']);

export function resolveVariantColorHex(colorName?: string, colorHex?: string): string {
  if (colorHex && /^#[\da-fA-F]{3,8}$/.test(colorHex.trim())) {
    return colorHex.trim();
  }
  if (!colorName) return '';
  const needle = colorName.trim().toLowerCase();
  const preset = VARIANT_COLOR_PRESETS.find((c) => c.name.toLowerCase() === needle);
  if (preset) return preset.hex;
  // Partial keyword match for descriptive color names like "Noir Black", "Vintage Cream Ivory"
  const partial = VARIANT_COLOR_PRESETS.find((c) => needle.includes(c.name.toLowerCase()));
  if (partial) return partial.hex;
  if (needle.includes('noir')) return '#1F1B1D';
  if (needle.includes('cream')) return '#F3EDE2';
  if (needle.includes('pearl')) return '#F6F3EC';
  if (needle.includes('rose')) return '#C98A7C';
  return '';
}

export function extractVariantDisplay(variants: ProductVariant[] = []) {
  const colorMap = new Map<string, { name: string; hex: string }>();
  const sizes: string[] = [];
  const sizeSet = new Set<string>();

  for (const variant of variants) {
    const attr = variant.attributes || {};
    const sizeRaw = attr.size?.trim();
    if (sizeRaw && !sizeSet.has(sizeRaw.toUpperCase())) {
      sizeSet.add(sizeRaw.toUpperCase());
      sizes.push(sizeRaw);
    } else if (!sizeRaw && variant.name) {
      const upperName = variant.name.trim().toUpperCase();
      if (STANDARD_SIZE_SET.has(upperName) && !sizeSet.has(upperName)) {
        sizeSet.add(upperName);
        sizes.push(variant.name.trim());
      }
    }

    const colorRaw = attr.color?.trim();
    const hexRaw = resolveVariantColorHex(colorRaw, attr.colorHex);
    if (colorRaw || hexRaw) {
      const key = (colorRaw || hexRaw).toLowerCase();
      if (!colorMap.has(key)) {
        colorMap.set(key, {
          name: colorRaw || hexRaw,
          hex: hexRaw || '#B8A28A',
        });
      }
    }
  }

  return {
    colors: [...colorMap.values()],
    sizes,
  };
}

export function buildVariantLabel(color?: string, size?: string, fallback = ''): string {
  const parts = [color?.trim(), size?.trim()].filter(Boolean);
  return parts.length > 0 ? parts.join(' / ') : fallback;
}
