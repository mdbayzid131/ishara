'use client';

import React, { useState } from 'react';
import { Minus, Plus, Ruler, Trash2 } from 'lucide-react';
import { VARIANT_SIZE_PRESETS, cleanSizeAttributes } from '@/lib/variant-options';

export interface EditableVariant {
  id?: string;
  name: string;
  sku: string;
  stock: number;
  price?: number | '';
  image?: string;
  attributes?: Record<string, string | undefined>;
}

interface VariantRowEditorProps {
  variant: EditableVariant;
  basePricePlaceholder: string;
  onChange: (updated: EditableVariant) => void;
  onRemove: () => void;
}

export default function VariantRowEditor({
  variant,
  basePricePlaceholder,
  onChange,
  onRemove,
}: VariantRowEditorProps) {
  const sizeVal = variant.attributes?.size || '';
  const isPresetSize = VARIANT_SIZE_PRESETS.some(
    (s) => s.toLowerCase() === sizeVal.trim().toLowerCase()
  );

  const [customSizeMode, setCustomSizeMode] = useState(Boolean(sizeVal && !isPresetSize));

  const handleSizeChange = (nextSize: string) => {
    const trimmedNext = nextSize.trim();
    const shouldAutoSyncName =
      !variant.name.trim() ||
      variant.name.startsWith('Option ') ||
      variant.name.trim() === sizeVal.trim();

    const nextName = shouldAutoSyncName ? trimmedNext || variant.name : variant.name;

    onChange({
      ...variant,
      name: nextName,
      image: undefined,
      attributes: cleanSizeAttributes(nextSize, variant.attributes),
    });
  };

  const isOutOfStock = (Number(variant.stock) || 0) <= 0;

  return (
    <div
      className={`p-3 rounded-2xl border transition-colors ${
        isOutOfStock
          ? 'bg-red-50/40 border-red-200/80'
          : 'bg-surface border-line hover:border-brand/40'
      }`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        {/* Size Selector */}
        <div className="sm:col-span-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted flex items-center gap-1 mb-1">
            <Ruler className="w-3 h-3 text-brand-ink" />
            <span>Size *</span>
          </label>
          {customSizeMode ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                placeholder="e.g. 38 / 50ml"
                value={sizeVal}
                onChange={(e) => handleSizeChange(e.target.value)}
                className="flex-1 min-w-0 px-2.5 py-1.5 bg-page border border-line rounded-xl text-xs font-semibold text-ink focus:outline-none focus:border-brand"
              />
              <button
                type="button"
                onClick={() => {
                  setCustomSizeMode(false);
                  if (!isPresetSize) handleSizeChange('M');
                }}
                title="Switch back to preset sizes"
                className="px-2 py-1.5 text-[10px] font-bold text-brand-ink bg-page border border-line rounded-xl hover:bg-subtle cursor-pointer shrink-0"
              >
                List
              </button>
            </div>
          ) : (
            <select
              value={sizeVal}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '__custom__') {
                  setCustomSizeMode(true);
                  handleSizeChange(sizeVal || '38');
                } else {
                  handleSizeChange(val);
                }
              }}
              className="w-full px-2.5 py-1.5 bg-page border border-line rounded-xl text-xs font-semibold text-ink focus:outline-none focus:border-brand cursor-pointer"
            >
              <option value="">Choose Size…</option>
              {VARIANT_SIZE_PRESETS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
              <option value="__custom__">Custom Size…</option>
            </select>
          )}
        </div>

        {/* Display Label */}
        <div className="sm:col-span-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted block mb-1">
            Button Label *
          </label>
          <input
            type="text"
            value={variant.name}
            onChange={(e) => onChange({ ...variant, name: e.target.value })}
            placeholder="e.g. M"
            className="w-full px-2.5 py-1.5 bg-page border border-line rounded-xl text-xs font-semibold text-ink focus:outline-none focus:border-brand"
          />
        </div>

        {/* SKU */}
        <div className="sm:col-span-3">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted block mb-1">
            SKU *
          </label>
          <input
            type="text"
            value={variant.sku}
            onChange={(e) => onChange({ ...variant, sku: e.target.value })}
            placeholder="ISH-DRESS-M"
            className="w-full px-2.5 py-1.5 bg-page border border-line rounded-xl text-xs font-mono text-ink focus:outline-none focus:border-brand"
          />
        </div>

        {/* Price Override */}
        <div className="sm:col-span-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted block mb-1">
            Price (৳)
          </label>
          <input
            type="text"
            inputMode="numeric"
            placeholder={basePricePlaceholder}
            title="Optional size-specific price (leave blank to use base price)"
            value={variant.price ?? ''}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '');
              onChange({ ...variant, price: digits === '' ? undefined : Number(digits) });
            }}
            className="w-full px-2 py-1.5 bg-page border border-line rounded-xl text-xs font-bold text-center text-ink focus:outline-none focus:border-brand"
          />
          {variant.price !== undefined &&
            Number(variant.price) > 0 &&
            Number(variant.price) < 10 &&
            Number(basePricePlaceholder) >= 100 && (
              <span className="text-[9px] font-bold text-red-600 block text-center mt-0.5">
                Check low price!
              </span>
            )}
        </div>

        {/* Stock Stepper + Remove */}
        <div className="sm:col-span-3 flex items-end gap-1.5">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Stock
              </label>
              {isOutOfStock && (
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-red-600 text-on-primary">
                  Out
                </span>
              )}
            </div>
            <div className="flex items-center bg-page border border-line rounded-xl overflow-hidden">
              <button
                type="button"
                aria-label="Decrease variant stock"
                onClick={() =>
                  onChange({ ...variant, stock: Math.max(0, (Number(variant.stock) || 0) - 1) })
                }
                className="px-2 py-1.5 text-muted hover:text-ink hover:bg-subtle cursor-pointer shrink-0"
              >
                <Minus className="w-3 h-3" />
              </button>
              <input
                type="text"
                inputMode="numeric"
                aria-label={`Stock for ${variant.name || 'size'}`}
                value={String(variant.stock ?? 0)}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '');
                  onChange({
                    ...variant,
                    stock: digits === '' ? 0 : parseInt(digits, 10),
                  });
                }}
                className="w-full min-w-[2.25rem] py-1.5 bg-transparent text-xs font-bold text-center text-ink focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase variant stock"
                onClick={() =>
                  onChange({ ...variant, stock: (Number(variant.stock) || 0) + 1 })
                }
                className="px-2 py-1.5 text-muted hover:text-ink hover:bg-subtle cursor-pointer shrink-0"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onRemove}
            title="Remove size option"
            aria-label={`Remove ${variant.name || 'size'}`}
            className="p-2 text-red-600 hover:bg-red-50 rounded-xl border border-transparent hover:border-red-200 cursor-pointer shrink-0 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
