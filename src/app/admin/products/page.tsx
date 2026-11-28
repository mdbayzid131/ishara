'use client';

import React, { useState } from 'react';
import { useAdminList } from '@/lib/use-admin-list';
import ListPagination from '@/components/admin/ListPagination';
import Image from 'next/image';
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
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { CATEGORIES } from '@/data/mockProducts';
import { Product, ProductVariant } from '@/types';

export default function AdminProductsPage() {
  const { categories } = useStore();
  const categoryOptions = categories.length ? categories : CATEGORIES;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Quick Stock / Status Edit Modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editTotalStock, setEditTotalStock] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<string>('published');
  const [editVariants, setEditVariants] = useState<ProductVariant[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [page, setPage] = useState(1);
  const listQuery = new URLSearchParams({ includeUnpublished: '1', limit: '25', page: String(page), q: searchTerm, category: selectedCategory });
  const { data, isLoading, error: listError, refresh: fetchProducts } = useAdminList<{ products: Product[]; total: number; page: number; totalPages: number }>('/api/products?' + listQuery.toString());
  const productsList = listError ? [] : data?.products || [];

  const handleOpenEdit = (prod: Product) => {
    setEditingProduct(prod);
    setEditTotalStock(prod.totalStock);
    setEditStatus(prod.status || 'published');
    setEditVariants(prod.variants ? JSON.parse(JSON.stringify(prod.variants)) : []);
    setFeedbackMsg(null);
  };

  const handleSaveProductEdit = async () => {
    if (!editingProduct) return;
    setIsSaving(true);
    setFeedbackMsg(null);

    const calculatedStock =
      editVariants.length > 0
        ? editVariants.reduce((sum, v) => sum + (v.stock || 0), 0)
        : editTotalStock;

    try {
      const res = await fetch(`/api/admin/products/${editingProduct.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editStatus,
          totalStock: calculatedStock,
          variants: editVariants.map((v) => ({
            sku: v.sku,
            name: v.name,
            stock: Number(v.stock),
            price: v.price,
          })),
        }),
      });

      if (res.ok) {
        fetchProducts();
        setFeedbackMsg({ type: 'success', text: 'Inventory updated successfully!' });
        setTimeout(() => {
          setEditingProduct(null);
          setFeedbackMsg(null);
        }, 1200);
      } else {
        const data = await res.json();
        setFeedbackMsg({ type: 'error', text: data.error || 'Failed to update stock' });
      }
    } catch (err) {
      console.error(err);
      setFeedbackMsg({ type: 'error', text: 'Network error occurred while updating' });
    } finally {
      setIsSaving(false);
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
            Manage your collections, individual variant SKUs, price tags, and real-time stock levels.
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
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 bg-page border border-line rounded-xl text-xs text-ink focus:outline-none focus:border-brand"
          />
          <Search className="w-4 h-4 text-muted absolute left-3 top-3" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-muted" />
          <select
            value={selectedCategory}
            onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
            className="bg-page border border-line text-xs py-2 px-3 rounded-xl font-medium text-ink focus:outline-none focus:border-brand cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {listError && <div role="alert" className="p-4 border border-line rounded-xl text-sm">{listError} <button className="text-brand-ink underline ml-2" onClick={fetchProducts}>Retry</button></div>}
      <ListPagination page={data?.page || 1} totalPages={data?.totalPages || 1} total={data?.total || 0} loading={isLoading} onPage={setPage} />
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
                <th className="py-4 px-6 font-semibold text-right">Stock Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink">
              {!isLoading && !listError && filteredProducts.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted">No products match these filters.</td></tr>}
              {filteredProducts.map((p) => (
                <tr key={p.id || p.slug} className="hover:bg-page/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-page shrink-0 border border-line">
                        <Image
                          src={p.images && p.images[0] ? p.images[0] : '/images/placeholder.jpg'}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="font-bold text-ink max-w-xs truncate">{p.title}</h4>
                        <span className="text-[11px] text-muted">
                          SKU: {p.variants && p.variants[0]?.sku ? p.variants[0].sku : p.slug}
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
                    <button
                      onClick={() => handleOpenEdit(p)}
                      className="px-3 py-1.5 rounded-xl border border-line hover:text-brand-ink hover:bg-page font-semibold text-xs flex items-center gap-1.5 ml-auto cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Stock</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Product Stock & Status Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden border border-line flex flex-col">
            <div className="p-5 bg-page border-b border-line flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-brand-ink uppercase tracking-wider block">
                  Quick Stock Adjustment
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

            <div className="p-6 space-y-6">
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

              {/* Status */}
              <div>
                <label className="text-xs font-bold text-ink block mb-1">
                  Catalog Status
                </label>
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

              {/* Variants Stock Editor */}
              {editVariants && editVariants.length > 0 ? (
                <div className="space-y-3">
                  <label className="text-xs font-bold text-ink block">
                    Variant-Level Stock Quantities
                  </label>
                  <div className="space-y-2 border border-line rounded-2xl p-3 bg-page/50 max-h-56 overflow-y-auto">
                    {editVariants.map((v, idx) => (
                      <div
                        key={v.sku || idx}
                        className="flex items-center justify-between p-2.5 bg-surface rounded-xl border border-line"
                      >
                        <div className="min-w-0 pr-3">
                          <span className="font-bold text-xs text-ink block truncate">
                            {v.name}
                          </span>
                          <span className="text-[11px] font-mono text-muted">{v.sku}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <label className="text-[11px] text-muted">Stock:</label>
                          <input
                            type="number"
                            min="0"
                            value={v.stock}
                            onChange={(e) => {
                              const val = Math.max(0, parseInt(e.target.value) || 0);
                              setEditVariants((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, stock: val } : item))
                              );
                            }}
                            className="w-20 px-2.5 py-1.5 bg-page border border-line rounded-lg text-xs font-bold text-center text-ink focus:outline-none focus:border-brand"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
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
                    onChange={(e) => setEditTotalStock(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-2 bg-page border border-line rounded-xl text-xs font-bold text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              )}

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
                  <span>{isSaving ? 'Saving...' : 'Save Stock'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
