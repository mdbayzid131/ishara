'use client';

import React, { useState } from 'react';
import { Check, Layers, Plus, Sparkles } from 'lucide-react';
import VariantRowEditor, { type EditableVariant } from '@/components/admin/VariantRowEditor';
import {
  STANDARD_SIZE_SET,
  VARIANT_SIZE_PRESETS,
  cleanSizeAttributes,
  formatSizeSkuSuffix,
} from '@/lib/variant-options';

interface VariantsEditorSectionProps {
  hasVariants: boolean;
  onToggleHasVariants: (checked: boolean) => void;
  variants: EditableVariant[];
  onChangeVariants: React.Dispatch<React.SetStateAction<EditableVariant[]>>;
  basePrice: number | string;
  skuPrefix: string;
  compact?: boolean;
}

let tempVariantSeq = 0;
function nextTempVariantId(): string {
  tempVariantSeq += 1;
  return `size-opt-${tempVariantSeq}`;
}

export default function VariantsEditorSection({
  hasVariants,
  onToggleHasVariants,
  variants,
  onChangeVariants,
  basePrice,
  skuPrefix,
  compact = false,
}: VariantsEditorSectionProps) {
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [batchStockInput, setBatchStockInput] = useState('10');

  const safePrefix = (skuPrefix || 'SKU').trim().toUpperCase().replace(/[^A-Z0-9-]+/g, '-') || 'SKU';

  const existingSizes = new Set(
    variants
      .map((v) => (v.attributes?.size || v.name || '').trim().toUpperCase())
      .filter(Boolean)
  );

  const totalStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
  const defaultStockNum = Math.max(0, parseInt(batchStockInput, 10) || 10);

  const buildNewSizeVariant = (sizeLabel: string, indexOffset = 0): EditableVariant => {
    const clean = sizeLabel.trim();
    const suffix = formatSizeSkuSuffix(clean);
    let candidateSku = `${safePrefix}-${suffix}`;
    const usedSkus = new Set(variants.map((v) => v.sku.trim().toUpperCase()));
    if (usedSkus.has(candidateSku.toUpperCase())) {
      candidateSku = `${safePrefix}-${suffix}-${variants.length + indexOffset + 1}`;
    }

    return {
      id: nextTempVariantId(),
      name: clean,
      sku: candidateSku,
      stock: defaultStockNum,
      price: undefined,
      attributes: cleanSizeAttributes(clean),
    };
  };

  const handleQuickAddSize = (sizeLabel: string) => {
    const clean = sizeLabel.trim();
    if (!clean) return;
    if (existingSizes.has(clean.toUpperCase())) return;
    onChangeVariants((prev) => [...prev, buildNewSizeVariant(clean)]);
  };

  const handleAddStandardSet = () => {
    const missing = STANDARD_SIZE_SET.filter((s) => !existingSizes.has(s.toUpperCase()));
    if (missing.length === 0) return;
    onChangeVariants((prev) => [
      ...prev,
      ...missing.map((sizeLabel, idx) => buildNewSizeVariant(sizeLabel, idx)),
    ]);
  };

  const handleAddCustomSize = () => {
    const trimmed = customSizeInput.trim();
    if (!trimmed) return;
    if (!existingSizes.has(trimmed.toUpperCase())) {
      onChangeVariants((prev) => [...prev, buildNewSizeVariant(trimmed)]);
    }
    setCustomSizeInput('');
  };

  const handleAddBlankRow = () => {
    const nextIdx = variants.length + 1;
    onChangeVariants((prev) => [
      ...prev,
      {
        id: nextTempVariantId(),
        name: '',
        sku: `${safePrefix}-${nextIdx}`,
        stock: defaultStockNum,
        price: undefined,
        attributes: {},
      },
    ]);
  };

  const handleApplyBatchStock = () => {
    const parsed = Math.max(0, parseInt(batchStockInput, 10) || 0);
    onChangeVariants((prev) => prev.map((v) => ({ ...v, stock: parsed })));
  };

  return (
    <div
      className={
        compact
          ? 'space-y-3 border-t border-line pt-4'
          : 'bg-surface p-6 sm:p-8 rounded-3xl border border-line shadow-xs space-y-5'
      }
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`${compact ? 'text-xs' : 'text-base'} font-bold text-ink flex items-center gap-1.5`}>
              <Layers className="w-4 h-4 text-brand-ink" />
              <span>Size Variants</span>
            </h2>
            {hasVariants && (
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-page border border-line text-[10px] font-bold text-ink">
                  {variants.length} {variants.length === 1 ? 'Size' : 'Sizes'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-page border border-line text-[10px] font-bold text-brand-ink">
                  {totalStock} in Stock
                </span>
              </div>
            )}
          </div>
          <p className="text-[11px] text-muted">
            One model/color per product listing — add small, medium, large, or custom size options
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-page border border-line hover:border-brand/40 cursor-pointer transition-colors">
          <input
            type="checkbox"
            checked={hasVariants}
            onChange={(e) => {
              const checked = e.target.checked;
              onToggleHasVariants(checked);
              if (checked && variants.length === 0) {
                onChangeVariants([buildNewSizeVariant('M')]);
              }
            }}
            className="w-4 h-4 accent-brand cursor-pointer"
          />
          <span className="text-xs font-bold text-ink">Enable Size Options</span>
        </label>
      </div>

      {hasVariants && (
        <div className="space-y-3.5">
          {/* Quick Size Preset Bar */}
          <div className="p-3.5 rounded-2xl bg-page border border-line space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Quick Add Sizes
              </span>
              <button
                type="button"
                onClick={handleAddStandardSet}
                disabled={STANDARD_SIZE_SET.every((s) => existingSizes.has(s.toUpperCase()))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand/10 text-brand-ink hover:bg-brand/15 disabled:opacity-45 text-[11px] font-bold cursor-pointer disabled:cursor-default transition-colors"
              >
                <Sparkles className="w-3 h-3" />
                <span>Add Standard Set (S, M, L, XL)</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {VARIANT_SIZE_PRESETS.map((sizeLabel) => {
                const isAdded = existingSizes.has(sizeLabel.toUpperCase());
                return (
                  <button
                    key={sizeLabel}
                    type="button"
                    disabled={isAdded}
                    onClick={() => handleQuickAddSize(sizeLabel)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 border transition-all ${
                      isAdded
                        ? 'bg-brand text-on-primary border-brand cursor-default opacity-90'
                        : 'bg-surface text-ink border-line hover:border-brand hover:text-brand-ink cursor-pointer'
                    }`}
                  >
                    {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    <span>{sizeLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Size + Batch Stock Helpers */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 border-t border-line/70">
              <div className="flex items-center gap-1.5 flex-1 max-w-xs">
                <input
                  type="text"
                  value={customSizeInput}
                  onChange={(e) => setCustomSizeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSize();
                    }
                  }}
                  placeholder="Custom size (e.g. 38, 40, 50ml)"
                  className="flex-1 min-w-0 px-2.5 py-1.5 bg-surface border border-line rounded-xl text-xs text-ink focus:outline-none focus:border-brand"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSize}
                  disabled={!customSizeInput.trim()}
                  className="px-3 py-1.5 bg-surface border border-line hover:border-brand disabled:opacity-45 text-xs font-bold text-ink rounded-xl cursor-pointer disabled:cursor-default shrink-0 transition-colors"
                >
                  + Add
                </button>
              </div>

              {variants.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-muted whitespace-nowrap">
                    Set all stock:
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Stock amount to apply to all sizes"
                    value={batchStockInput}
                    onChange={(e) => setBatchStockInput(e.target.value.replace(/\D/g, ''))}
                    className="w-16 px-2 py-1 bg-surface border border-line rounded-xl text-xs font-bold text-center text-ink focus:outline-none focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={handleApplyBatchStock}
                    className="px-2.5 py-1 bg-surface border border-line hover:bg-subtle text-[11px] font-bold text-brand-ink rounded-xl cursor-pointer transition-colors"
                  >
                    Apply All
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Active Variant Rows */}
          <div className={compact ? 'space-y-2 max-h-72 overflow-y-auto pr-0.5' : 'space-y-2.5'}>
            {variants.map((v, idx) => (
              <VariantRowEditor
                key={v.id || `${idx}-${v.sku}`}
                variant={v}
                basePricePlaceholder={String(basePrice || '0')}
                onChange={(updated) =>
                  onChangeVariants((prev) =>
                    prev.map((item, i) =>
                      i === idx
                        ? {
                            ...item,
                            ...updated,
                            price: updated.price === '' ? undefined : updated.price,
                            attributes: updated.attributes || {},
                          }
                        : item
                    )
                  )
                }
                onRemove={() =>
                  onChangeVariants((prev) => prev.filter((_, i) => i !== idx))
                }
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleAddBlankRow}
            className="px-3.5 py-2 bg-surface border border-dashed border-line hover:border-brand hover:bg-page text-xs font-bold text-brand-ink rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Empty Size Row</span>
          </button>
        </div>
      )}
    </div>
  );
}
