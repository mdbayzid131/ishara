'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  VARIANT_COLOR_PRESETS,
  VARIANT_SIZE_PRESETS,
  buildVariantLabel,
  resolveVariantColorHex,
} from '@/lib/variant-options';

export interface EditableVariant {
  id?: string;
  name: string;
  sku: string;
  stock: number;
  price?: number | '';
  attributes?: Record<string, string | undefined>;
}

interface VariantRowEditorProps {
  variant: EditableVariant;
  basePricePlaceholder: string;
  onChange: (updated: EditableVariant) => void;
  onRemove: () => void;
}

function cleanAttributes(
  color: string,
  colorHex: string,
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
  if (color.trim()) next.color = color.trim();
  if (color.trim() && colorHex.trim()) next.colorHex = colorHex.trim();
  if (size.trim()) next.size = size.trim();
  return next;
}

export default function VariantRowEditor({
  variant,
  basePricePlaceholder,
  onChange,
  onRemove,
}: VariantRowEditorProps) {
  const colorName = variant.attributes?.color || '';
  const colorHex = resolveVariantColorHex(colorName, variant.attributes?.colorHex);
  const sizeVal = variant.attributes?.size || '';

  const isPresetColor = VARIANT_COLOR_PRESETS.some(
    (c) => c.name.toLowerCase() === colorName.trim().toLowerCase()
  );
  const isPresetSize = VARIANT_SIZE_PRESETS.some(
    (s) => s.toLowerCase() === sizeVal.trim().toLowerCase()
  );

  const [customColorMode, setCustomColorMode] = useState(Boolean(colorName && !isPresetColor));
  const [customSizeMode, setCustomSizeMode] = useState(Boolean(sizeVal && !isPresetSize));

  const updateColorAndSize = (nextColor: string, nextHex: string, nextSize: string) => {
    const prevAutoLabel = buildVariantLabel(colorName, sizeVal);
    const shouldAutoUpdateName =
      !variant.name.trim() ||
      variant.name.startsWith('Option ') ||
      (prevAutoLabel && variant.name.trim() === prevAutoLabel);

    const nextName = shouldAutoUpdateName
      ? buildVariantLabel(nextColor, nextSize, variant.name)
      : variant.name;

    onChange({
      ...variant,
      name: nextName,
      attributes: cleanAttributes(nextColor, nextHex, nextSize, variant.attributes),
    });
  };

  return (
    <div className="p-3 bg-surface rounded-xl border border-line space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        {/* Color Selector */}
        <div className="sm:col-span-3">
          <label className="text-[10px] font-bold uppercase text-muted block mb-1">
            Color (Optional)
          </label>
          <div className="flex items-center gap-1.5">
            <select
              value={customColorMode ? '__custom__' : colorName}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '__custom__') {
                  setCustomColorMode(true);
                  const fallbackHex = colorHex || VARIANT_COLOR_PRESETS[3].hex;
                  updateColorAndSize(colorName || 'Custom', fallbackHex, sizeVal);
                } else {
                  setCustomColorMode(false);
                  const preset = VARIANT_COLOR_PRESETS.find((c) => c.name === val);
                  updateColorAndSize(val, preset?.hex || '', sizeVal);
                }
              }}
              className="flex-1 min-w-0 px-2.5 py-1.5 bg-page border border-line rounded-lg text-xs font-medium text-ink focus:outline-none focus:border-brand"
            >
              <option value="">No Color</option>
              {VARIANT_COLOR_PRESETS.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
              <option value="__custom__">Custom Color…</option>
            </select>
            {colorName && (
              <input
                type="color"
                aria-label="Pick swatch color"
                title="Adjust swatch color"
                value={colorHex || VARIANT_COLOR_PRESETS[3].hex}
                onChange={(e) => updateColorAndSize(colorName, e.target.value, sizeVal)}
                className="w-7 h-7 rounded-lg border border-line bg-page p-0.5 cursor-pointer shrink-0"
              />
            )}
          </div>
          {customColorMode && (
            <input
              type="text"
              placeholder="Color name (e.g. Maroon)"
              value={colorName}
              onChange={(e) =>
                updateColorAndSize(e.target.value, colorHex || VARIANT_COLOR_PRESETS[3].hex, sizeVal)
              }
              className="mt-1.5 w-full px-2.5 py-1 bg-page border border-line rounded-lg text-xs text-ink focus:outline-none focus:border-brand"
            />
          )}
        </div>

        {/* Size Selector */}
        <div className="sm:col-span-2">
          <label className="text-[10px] font-bold uppercase text-muted block mb-1">
            Size (Optional)
          </label>
          <select
            value={customSizeMode ? '__custom__' : sizeVal}
            onChange={(e) => {
              const val = e.target.value;
              if (val === '__custom__') {
                setCustomSizeMode(true);
                updateColorAndSize(colorName, colorHex, sizeVal || '38');
              } else {
                setCustomSizeMode(false);
                updateColorAndSize(colorName, colorHex, val);
              }
            }}
            className="w-full px-2.5 py-1.5 bg-page border border-line rounded-lg text-xs font-medium text-ink focus:outline-none focus:border-brand"
          >
            <option value="">No Size</option>
            {VARIANT_SIZE_PRESETS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            <option value="__custom__">Custom Size…</option>
          </select>
          {customSizeMode && (
            <input
              type="text"
              placeholder="e.g. 38 / 50ml"
              value={sizeVal}
              onChange={(e) => updateColorAndSize(colorName, colorHex, e.target.value)}
              className="mt-1.5 w-full px-2.5 py-1 bg-page border border-line rounded-lg text-xs text-ink focus:outline-none focus:border-brand"
            />
          )}
        </div>

        {/* Variant Display Name */}
        <div className="sm:col-span-3">
          <label className="text-[10px] font-bold uppercase text-muted block mb-1">
            Option Label *
          </label>
          <input
            type="text"
            value={variant.name}
            onChange={(e) => onChange({ ...variant, name: e.target.value })}
            placeholder="e.g. Black / M"
            className="w-full px-2.5 py-1.5 bg-page border border-line rounded-lg text-xs font-semibold text-ink focus:outline-none focus:border-brand"
          />
        </div>

        {/* SKU */}
        <div className="sm:col-span-2">
          <label className="text-[10px] font-bold uppercase text-muted block mb-1">
            SKU *
          </label>
          <input
            type="text"
            value={variant.sku}
            onChange={(e) => onChange({ ...variant, sku: e.target.value })}
            placeholder="SKU-M"
            className="w-full px-2.5 py-1.5 bg-page border border-line rounded-lg text-xs font-mono text-ink focus:outline-none focus:border-brand"
          />
        </div>

        {/* Price & Stock & Remove */}
        <div className="sm:col-span-2 flex items-end gap-1.5">
          <div className="flex-1 min-w-0">
            <label className="text-[10px] font-bold uppercase text-muted block mb-1">
              Price
            </label>
            <input
              type="number"
              min="1"
              placeholder={basePricePlaceholder}
              value={variant.price ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                onChange({ ...variant, price: raw === '' ? undefined : Number(raw) });
              }}
              className="w-full px-1.5 py-1.5 bg-page border border-line rounded-lg text-xs font-bold text-center text-ink focus:outline-none focus:border-brand"
            />
          </div>
          <div className="w-14 shrink-0">
            <label className="text-[10px] font-bold uppercase text-muted block mb-1">
              Stock
            </label>
            <input
              type="number"
              min="0"
              value={variant.stock}
              onChange={(e) =>
                onChange({ ...variant, stock: Math.max(0, parseInt(e.target.value, 10) || 0) })
              }
              className="w-full px-1.5 py-1.5 bg-page border border-line rounded-lg text-xs font-bold text-center text-ink focus:outline-none focus:border-brand"
            />
          </div>
          <button
            type="button"
            onClick={onRemove}
            title="Remove variant option"
            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
