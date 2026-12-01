'use client';

import React, { useState } from 'react';
import { useAdminList } from '@/lib/use-admin-list';
import ListPagination from '@/components/admin/ListPagination';
import Image from '@/components/product/ProductImage';
import Link from 'next/link';
import {
  Search,
  Filter,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Plus,
  X,
  Save,
  Archive,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { CATEGORIES } from '@/data/mockProducts';
import { PRODUCT_BADGE_PRESETS } from '@/lib/product-badges';
import { Product, ProductVariant } from '@/types';

export default function AdminProductsPage() {
  const { categories } = useStore();
  const categoryOptions = categories.length ? categories : CATEGORIES;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all');
  const [tableFeedback, setTableFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    type: 'archive' | 'delete';
    product: Product;
  } | null>(null);
  const [isActionSubmitting, setIsActionSubmitting] = useState(false);
  const [actionModalError, setActionModalError] = useState('');

  // Full Edit Modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editCategorySlug, setEditCategorySlug] = useState('');
  const [editBasePrice, setEditBasePrice] = useState<number>(0);
  const [editCompareAtPrice, setEditCompareAtPrice] = useState<string>('');
  const [editBadge, setEditBadge] = useState('');
  const [editIsFeatured, setEditIsFeatured] = useState(false);
  const [editShortDescription, setEditShortDescription] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [editTotalStock, setEditTotalStock] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<string>('published');
  const [editHasVariants, setEditHasVariants] = useState(false);
  const [editVariants, setEditVariants] = useState<ProductVariant[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [page, setPage] = useState(1);
  const listQuery = new URLSearchParams({
    includeUnpublished: '1',
    limit: '25',
    page: String(page),
    q: searchTerm,
    category: selectedCategory,
    status: statusFilter,
  });
  const {
    data,
    isLoading,
    error: listError,
    refresh: fetchProducts,
  } = useAdminList<{ products: Product[]; total: number; page: number; totalPages: number }>(
    '/api/products?' + listQuery.toString()
  );
  const productsList = listError ? [] : data?.products || [];

  const handleOpenEdit = (prod: Product) => {
    setEditingProduct(prod);
    setEditTitle(prod.title || '');
    setEditSlug(prod.slug || '');
    setEditSku(prod.sku || '');
    setEditCategorySlug(prod.categorySlug || categoryOptions[0]?.slug || 'handbags');
    setEditBasePrice(prod.basePrice || 0);
    setEditCompareAtPrice(prod.compareAtPrice ? String(prod.compareAtPrice) : '');
    setEditBadge(prod.badge || '');
    setEditIsFeatured(Boolean(prod.isFeatured));
    setEditShortDescription(prod.shortDescription || '');
    setEditDescription(prod.description || '');
    setEditImages(prod.images ? [...prod.images] : []);
    setNewImageUrl('');
    setEditTotalStock(prod.totalStock);
    setEditStatus(prod.status || 'published');
    const existingVariants = prod.variants ? JSON.parse(JSON.stringify(prod.variants)) : [];
    setEditHasVariants(Boolean(prod.hasVariants && existingVariants.length > 0));
    setEditVariants(existingVariants);
    setFeedbackMsg(null);
  };

  const handleAddEditVariant = () => {
    const baseSku = editSku.trim() || editSlug.trim().slice(0, 6).toUpperCase() || 'SKU';
    setEditVariants((prev) => [
      ...prev,
      {
        id: `new-${Date.now()}-${prev.length + 1}`,
        name: `Option ${prev.length + 1}`,
        sku: `${baseSku}-${prev.length + 1}`,
        attributes: {},
        stock: 10,
        price: undefined,
      },
    ]);
  };

  const handleSaveProductEdit = async () => {
    if (!editingProduct) return;
    if (!editTitle.trim() || !editSlug.trim() || editBasePrice <= 0) {
      setFeedbackMsg({ type: 'error', text: 'Title, slug, and positive base price are required.' });
      return;
    }

    const parsedCompare = editCompareAtPrice.trim() ? Number(editCompareAtPrice) : null;
    if (parsedCompare !== null && parsedCompare > 0 && parsedCompare <= Number(editBasePrice)) {
      setFeedbackMsg({ type: 'error', text: 'Compare-at price must be greater than base price.' });
      return;
    }

    if (editHasVariants) {
      if (editVariants.length === 0) {
        setFeedbackMsg({
          type: 'error',
          text: 'Please add at least one variant option, or uncheck Has Variants.',
        });
        return;
      }
      if (editVariants.some((v) => !v.name?.trim() || !v.sku?.trim())) {
        setFeedbackMsg({ type: 'error', text: 'Every variant must have both a Name and a SKU.' });
        return;
      }
      const skuSet = new Set(editVariants.map((v) => v.sku.trim().toLowerCase()));
      if (skuSet.size !== editVariants.length) {
        setFeedbackMsg({ type: 'error', text: 'Each variant must have a unique SKU.' });
        return;
      }
    }

    setIsSaving(true);
    setFeedbackMsg(null);

    const calculatedStock =
      editHasVariants && editVariants.length > 0
        ? editVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
        : editTotalStock;

    const selectedCat = categoryOptions.find((c) => c.slug === editCategorySlug);

    try {
      const targetId = editingProduct.id || editingProduct.slug;
      const res = await fetch(`/api/admin/products/${targetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle.trim(),
          slug: editSlug.trim().toLowerCase(),
          sku: editSku.trim(),
          category: selectedCat?.name || editingProduct.category,
          categorySlug: selectedCat?.slug || editCategorySlug,
          basePrice: Number(editBasePrice),
          compareAtPrice: parsedCompare && parsedCompare > 0 ? parsedCompare : null,
          badge: editBadge.trim(),
          isFeatured: editIsFeatured,
          shortDescription: editShortDescription.trim(),
          description: editDescription.trim(),
          images: editImages,
          status: editStatus,
          totalStock: calculatedStock,
          hasVariants: editHasVariants,
          variants: editHasVariants
            ? editVariants.map((v) => ({
                sku: v.sku.trim(),
                name: v.name.trim(),
                stock: Math.max(0, Number(v.stock) || 0),
                price: v.price !== undefined && v.price !== null && Number(v.price) > 0 ? Number(v.price) : null,
              }))
            : [],
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        fetchProducts();
        setFeedbackMsg({ type: 'success', text: 'Product updated successfully!' });
        setTimeout(() => {
          setEditingProduct(null);
          setFeedbackMsg(null);
        }, 1000);
      } else {
        setFeedbackMsg({ type: 'error', text: resData.error || 'Failed to update product' });
      }
    } catch (err) {
      console.error(err);
      setFeedbackMsg({ type: 'error', text: 'Network error occurred while updating' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchiveProduct = (prod: Product) => {
    setActionModalError('');
    setPendingAction({ type: 'archive', product: prod });
  };

  const handleRestoreProduct = async (prod: Product) => {
    setTableFeedback(null);
    try {
      const res = await fetch(`/api/admin/products/${prod.id || prod.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'published' }),
      });
      const resData = await res.json();
      if (res.ok) {
        setTableFeedback({ type: 'success', text: `"${prod.title}" is now Published (Live in Store).` });
        fetchProducts();
      } else {
        setTableFeedback({ type: 'error', text: resData.error || 'Could not publish product.' });
      }
    } catch (err) {
      console.error(err);
      setTableFeedback({ type: 'error', text: 'Network error while publishing product.' });
    }
  };

  const handleDeleteProduct = (prod: Product) => {
    setActionModalError('');
    setPendingAction({ type: 'delete', product: prod });
  };

  const handleConfirmPendingAction = async () => {
    if (!pendingAction) return;
    const { type, product } = pendingAction;
    setIsActionSubmitting(true);
    setActionModalError('');
    setTableFeedback(null);
    try {
      const url =
        type === 'delete'
          ? `/api/admin/products/${product.id || product.slug}?permanent=1`
          : `/api/admin/products/${product.id || product.slug}`;
      const res = await fetch(url, { method: 'DELETE' });
      const resData = await res.json();
      if (res.ok) {
        setPendingAction(null);
        setTableFeedback({
          type: 'success',
          text:
            type === 'delete'
              ? `"${product.title}" permanently deleted.`
              : `"${product.title}" moved to Archive.`,
        });
        fetchProducts();
      } else {
        setActionModalError(resData.error || `Could not ${type} product.`);
      }
    } catch (err) {
      console.error(err);
      setActionModalError(`Network error while trying to ${type} product.`);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  const filteredProducts = productsList;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
            Product Catalog & Variant Inventory
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Manage product details, pricing, images, variant SKUs, and real-time stock levels.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/products/new"
            className="px-3.5 py-2.5 bg-brand hover:bg-brand-hover text-on-primary text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </Link>
          <button
            onClick={fetchProducts}
            disabled={isLoading}
            className="px-3.5 py-2.5 bg-surface border border-line hover:bg-page text-ink text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-brand-ink' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-surface p-4 rounded-2xl border border-line shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search products by title or category..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2.5 bg-page border border-line rounded-xl text-xs text-ink focus:outline-none focus:border-brand"
          />
          <Search className="w-4 h-4 text-muted absolute left-3 top-3" />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-1.5">
            {(['all', 'published', 'draft', 'archived'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer ${
                  statusFilter === st
                    ? 'bg-brand text-on-primary shadow-xs'
                    : 'bg-page text-muted hover:bg-surface border border-line'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted" />
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="bg-page border border-line text-xs py-2 px-3 rounded-xl font-medium text-ink focus:outline-none focus:border-brand cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat.id || cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {tableFeedback && (
        <div
          role="status"
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between ${
            tableFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{tableFeedback.text}</span>
          <button
            type="button"
            onClick={() => setTableFeedback(null)}
            className="p-1 rounded-lg hover:bg-surface/60"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {listError && (
        <div role="alert" className="p-4 border border-line rounded-xl text-sm">
          {listError}{' '}
          <button className="text-brand-ink underline ml-2" onClick={fetchProducts}>
            Retry
          </button>
        </div>
      )}
      <ListPagination
        page={data?.page || 1}
        totalPages={data?.totalPages || 1}
        total={data?.total || 0}
        loading={isLoading}
        onPage={setPage}
      />

      {/* Table */}
      <div className="bg-surface rounded-3xl border border-line shadow-xs overflow-hidden">
        <div className="overflow-x-auto" aria-busy={isLoading} inert={isLoading}>
          <table className="w-full text-left text-xs">
            <thead className="bg-page text-muted uppercase tracking-wider border-b border-line">
              <tr>
                <th className="py-4 px-6 font-semibold">Product</th>
                <th className="py-4 px-6 font-semibold">Category</th>
                <th className="py-4 px-6 font-semibold">Price (BDT)</th>
                <th className="py-4 px-6 font-semibold">Variant Count</th>
                <th className="py-4 px-6 font-semibold">Total Stock</th>
                <th className="py-4 px-6 font-semibold">Status</th>
                <th className="py-4 px-6 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink">
              {!isLoading && !listError && filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    No products match these filters.
                  </td>
                </tr>
              )}
              {filteredProducts.map((p) => (
                <tr key={p.id || p.slug} className="hover:bg-page/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-page shrink-0 border border-line">
                        <Image
                          src={p.images && p.images[0] ? p.images[0] : '/images/ishara-emblem.png'}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="font-bold text-ink max-w-xs truncate">{p.title}</h4>
                        <span className="text-[11px] text-muted">
                          SKU: {p.sku || (p.variants && p.variants[0]?.sku ? p.variants[0].sku : p.slug)}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-medium text-muted">{p.category}</td>
                  <td className="py-4 px-6 font-bold text-brand-ink">
                    ৳{p.basePrice.toLocaleString()}
                  </td>
                  <td className="py-4 px-6">
                    {p.hasVariants && p.variants?.length ? (
                      <span className="px-2.5 py-1 bg-brand-soft text-brand-ink rounded-full text-[10px] font-bold">
                        {p.variants.length} Variants
                      </span>
                    ) : (
                      <span className="text-muted">Standard</span>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    {p.totalStock > 10 ? (
                      <span className="font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {p.totalStock} units
                      </span>
                    ) : p.totalStock > 0 ? (
                      <span className="font-bold text-amber-600 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> {p.totalStock} low stock
                      </span>
                    ) : (
                      <span className="font-bold text-rose-600 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Out of Stock
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    {(() => {
                      const prodStatus = p.status || 'published';
                      const badgeClass =
                        prodStatus === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : prodStatus === 'draft'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700';
                      return (
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${badgeClass}`}>
                          {prodStatus}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="px-3 py-1.5 rounded-xl border border-line hover:text-brand-ink hover:bg-page font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      {p.status !== 'published' && (
                        <button
                          onClick={() => handleRestoreProduct(p)}
                          title="Restore / Publish to Store"
                          className="p-1.5 rounded-xl border border-line text-emerald-700 hover:bg-emerald-50 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {p.status !== 'archived' && (
                        <button
                          onClick={() => handleArchiveProduct(p)}
                          title="Archive product (hide safely)"
                          className="p-1.5 rounded-xl border border-line text-muted hover:text-amber-700 hover:bg-amber-50 cursor-pointer transition-colors"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteProduct(p)}
                        title="Permanently delete (only if no orders exist)"
                        className="p-1.5 rounded-xl border border-line text-muted hover:text-red-700 hover:bg-red-50 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Product Edit Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-line flex flex-col max-h-[90vh]">
            <div className="p-5 bg-page border-b border-line flex items-center justify-between shrink-0">
              <div>
                <span className="text-xs font-bold text-brand-ink uppercase tracking-wider block">
                  Edit Product Details & Inventory
                </span>
                <h3 className="font-bold text-sm text-ink max-w-md truncate">
                  {editingProduct.title}
                </h3>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="p-2 text-muted hover:text-ink rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              {feedbackMsg && (
                <div
                  className={`p-3 rounded-xl text-xs font-bold ${
                    feedbackMsg.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {feedbackMsg.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-ink block mb-1">Product Title *</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-ink block mb-1">URL Slug *</label>
                  <input
                    type="text"
                    value={editSlug}
                    onChange={(e) => setEditSlug(e.target.value.toLowerCase())}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs font-mono text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-ink block mb-1">Product SKU</label>
                  <input
                    type="text"
                    placeholder="ISH-HB-001"
                    value={editSku}
                    onChange={(e) => setEditSku(e.target.value)}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs font-mono text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-ink block mb-1">Category</label>
                  <select
                    value={editCategorySlug}
                    onChange={(e) => setEditCategorySlug(e.target.value)}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-brand"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-ink block mb-1">Base Price (BDT) *</label>
                  <input
                    type="number"
                    min={1}
                    value={editBasePrice}
                    onChange={(e) => setEditBasePrice(Number(e.target.value))}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-ink block mb-1">Compare-at Price (BDT)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Optional original price"
                    value={editCompareAtPrice}
                    onChange={(e) => setEditCompareAtPrice(e.target.value)}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-ink block mb-1">Catalog Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-brand"
                  >
                    <option value="published">Published (Visible in Store)</option>
                    <option value="draft">Draft (Hidden)</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-ink block mb-1.5">Badge (Optional)</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {PRODUCT_BADGE_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setEditBadge(preset.value)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          editBadge === preset.value
                            ? 'bg-brand text-on-primary border-brand'
                            : 'bg-page text-ink border-line hover:bg-subtle'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Or type any custom badge (e.g. Best Seller, Eid Special)"
                    value={editBadge}
                    onChange={(e) => setEditBadge(e.target.value)}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand"
                  />
                  {editBadge === 'Studio preview' && (
                    <p className="text-[11px] text-amber-700 font-medium mt-1">
                      Marked as Coming Soon — shown as COMING SOON preview on store (ordering disabled).
                    </p>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsFeatured}
                  onChange={(e) => setEditIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-brand"
                />
                <span className="text-xs font-bold text-ink">Featured on Homepage</span>
              </label>

              {/* Short & Full Description */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-ink block mb-1">Short Description</label>
                  <input
                    type="text"
                    value={editShortDescription}
                    onChange={(e) => setEditShortDescription(e.target.value)}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-ink block mb-1">Full Description</label>
                  <textarea
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              {/* Images Editor */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-ink block">Product Images</label>
                <div className="flex flex-wrap gap-2">
                  {editImages.map((url, idx) => (
                    <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-line bg-page">
                      <Image src={url} alt="" fill sizes="64px" className="object-cover" />
                      <button
                        type="button"
                        onClick={() => setEditImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 bg-surface/90 text-rose-600 rounded-full p-0.5 cursor-pointer"
                        aria-label="Remove image"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="Paste image URL and click Add"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    className="flex-1 bg-page border border-line rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newImageUrl.trim()) {
                        setEditImages((prev) => [...prev, newImageUrl.trim()]);
                        setNewImageUrl('');
                      }
                    }}
                    className="px-3 py-2 bg-subtle border border-line rounded-xl text-xs font-bold text-ink hover:bg-page cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Variants Stock & Price Editor */}
              <div className="space-y-3 border-t border-line pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="text-xs font-bold text-ink block">
                      Inventory & Product Variants
                    </label>
                    <p className="text-[11px] text-muted">
                      {editHasVariants
                        ? `Total Stock across ${editVariants.length} variants: ${editVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)} units (set stock to 0 to mark Sold Out, or remove unused options)`
                        : 'Single stock quantity for this product'}
                    </p>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editHasVariants}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setEditHasVariants(checked);
                        if (checked && editVariants.length === 0) {
                          handleAddEditVariant();
                        }
                      }}
                      className="w-4 h-4 accent-brand"
                    />
                    <span className="text-xs font-bold text-ink">Has Variants</span>
                  </label>
                </div>

                {editHasVariants ? (
                  <div className="space-y-2.5 border border-line rounded-2xl p-3 bg-page/50">
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {editVariants.map((v, idx) => (
                        <div
                          key={v.id || idx}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end p-2.5 bg-surface rounded-xl border border-line"
                        >
                          <div className="sm:col-span-4">
                            <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                              Variant Name
                            </label>
                            <input
                              type="text"
                              value={v.name}
                              onChange={(e) =>
                                setEditVariants((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                                )
                              }
                              className="w-full px-2.5 py-1.5 bg-page border border-line rounded-lg text-xs font-semibold text-ink focus:outline-none focus:border-brand"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                              SKU
                            </label>
                            <input
                              type="text"
                              value={v.sku}
                              onChange={(e) =>
                                setEditVariants((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, sku: e.target.value } : item))
                                )
                              }
                              className="w-full px-2.5 py-1.5 bg-page border border-line rounded-lg text-xs font-mono text-ink focus:outline-none focus:border-brand"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                              Price
                            </label>
                            <input
                              type="number"
                              min="1"
                              placeholder={String(editBasePrice)}
                              value={v.price ?? ''}
                              onChange={(e) => {
                                const raw = e.target.value;
                                setEditVariants((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, price: raw === '' ? undefined : Number(raw) } : item
                                  )
                                );
                              }}
                              className="w-full px-2 py-1.5 bg-page border border-line rounded-lg text-xs font-bold text-center text-ink focus:outline-none focus:border-brand"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                              Stock
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={v.stock}
                              onChange={(e) => {
                                const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                                setEditVariants((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, stock: val } : item))
                                );
                              }}
                              className="w-full px-2 py-1.5 bg-page border border-line rounded-lg text-xs font-bold text-center text-ink focus:outline-none focus:border-brand"
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                setEditVariants((prev) => prev.filter((_, i) => i !== idx))
                              }
                              title="Remove variant option"
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleAddEditVariant}
                      className="px-3.5 py-2 bg-surface border border-line hover:bg-page text-xs font-bold text-brand-ink rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Variant Option</span>
                    </button>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-bold text-ink block mb-1">
                      Available Stock Count
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editTotalStock}
                      onChange={(e) => setEditTotalStock(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full px-3 py-2 bg-page border border-line rounded-xl text-xs font-bold text-ink focus:outline-none focus:border-brand"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 border border-line text-xs font-bold rounded-xl hover:bg-page transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveProductEdit}
                  disabled={isSaving}
                  className="px-5 py-2 bg-brand hover:bg-brand-hover disabled:opacity-60 text-on-primary text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Archive / Delete Confirmation Modal */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface w-full max-w-md rounded-3xl shadow-2xl border border-line overflow-hidden">
            <div className="p-5 bg-page border-b border-line flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                    pendingAction.type === 'delete'
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-amber-50 border-amber-200 text-amber-700'
                  }`}
                >
                  {pendingAction.type === 'delete' ? (
                    <Trash2 className="w-4 h-4" />
                  ) : (
                    <Archive className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-ink">
                    {pendingAction.type === 'delete' ? 'Permanently Delete Product' : 'Archive Product'}
                  </h3>
                  <p className="text-[11px] text-muted truncate max-w-[260px]">
                    {pendingAction.product.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isActionSubmitting}
                onClick={() => setPendingAction(null)}
                className="p-1.5 text-muted hover:text-ink rounded-xl transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {pendingAction.type === 'archive' ? (
                <p className="text-xs text-muted leading-relaxed">
                  Archiving <strong className="text-ink">{pendingAction.product.title}</strong> hides it
                  from the public store while preserving order &amp; stock history. You can restore it to
                  live anytime.
                </p>
              ) : (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs leading-relaxed">
                  This will permanently remove{' '}
                  <strong>{pendingAction.product.title}</strong> from the database and cannot be undone.
                  Products that already have customer orders cannot be deleted (archive them instead).
                </div>
              )}

              {actionModalError && (
                <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                  {actionModalError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isActionSubmitting}
                  onClick={() => setPendingAction(null)}
                  className="px-4 py-2 bg-page hover:bg-subtle border border-line text-ink text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isActionSubmitting}
                  onClick={handleConfirmPendingAction}
                  className={`px-4 py-2 text-on-primary text-xs font-bold rounded-xl transition-colors shadow-xs ${
                    pendingAction.type === 'delete'
                      ? 'bg-red-700 hover:bg-red-800'
                      : 'bg-brand hover:bg-brand-hover'
                  }`}
                >
                  {isActionSubmitting
                    ? 'Processing...'
                    : pendingAction.type === 'delete'
                    ? 'Delete Permanently'
                    : 'Move to Archive'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
