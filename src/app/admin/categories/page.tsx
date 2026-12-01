'use client';

import React, { useState, useEffect } from 'react';
import Image from '@/components/product/ProductImage';
import ImageUploadButton from '@/components/admin/ImageUploadButton';
import { Plus, Edit3, Trash2, X, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

interface CategoryItem {
  _id?: string;
  id?: string;
  name: string;
  slug: string;
  description?: string;
  image: string;
  itemCount?: number;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [modalError, setModalError] = useState('');
  const [pendingDeleteCategory, setPendingDeleteCategory] = useState<CategoryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Form states
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formImage, setFormImage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/categories?includeUnpublished=1');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.categories) {
          setCategories(data.categories);
        }
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch('/api/categories?includeUnpublished=1').then((res) => res.json()).then((data) => {
      if (active && data.success) setCategories(data.categories);
    }).catch(() => { if (active) setFeedback({ type: 'error', text: 'Could not load categories. Please retry.' }); }).finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  const openAddModal = () => {
    setFormName('');
    setFormSlug('');
    setFormDescription('');
    setFormImage('');
    setEditingCategory(null);
    setModalError('');
    setIsAddModalOpen(true);
  };

  const openEditModal = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setFormName(cat.name);
    setFormSlug(cat.slug);
    setFormDescription(cat.description || '');
    setFormImage(cat.image);
    setModalError('');
    setIsAddModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setFormName(val);
    if (!editingCategory) {
      setFormSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '')
      );
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formSlug.trim()) {
      setModalError('Name and slug are required.');
      return;
    }

    setIsSubmitting(true);
    setModalError('');
    setFeedback(null);

    try {
      if (editingCategory) {
        const targetId = editingCategory._id || editingCategory.id || editingCategory.slug;
        const res = await fetch(`/api/categories/${targetId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName.trim(),
            slug: formSlug.trim().toLowerCase(),
            description: formDescription.trim(),
            image: formImage.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(typeof data.error === 'string' ? data.error : 'Failed to update category');
        }

        setFeedback({ type: 'success', text: `Category "${formName}" updated!` });
      } else {
        const res = await fetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName.trim(),
            slug: formSlug.trim().toLowerCase(),
            description: formDescription.trim(),
            image: formImage.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(typeof data.error === 'string' ? data.error : 'Failed to create category');
        }

        setFeedback({ type: 'success', text: `Category "${formName}" added successfully!` });
      }

      setIsAddModalOpen(false);
      fetchCategories();
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Error saving category.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = (cat: CategoryItem) => {
    setDeleteError('');
    setPendingDeleteCategory(cat);
  };

  const handleConfirmDeleteCategory = async () => {
    if (!pendingDeleteCategory) return;
    setIsDeleting(true);
    setDeleteError('');

    try {
      const targetId = pendingDeleteCategory._id || pendingDeleteCategory.id || pendingDeleteCategory.slug;
      const res = await fetch(`/api/categories/${targetId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Failed to delete');

      setFeedback({ type: 'success', text: `Category "${pendingDeleteCategory.name}" removed.` });
      setCategories((prev) => prev.filter((c) => (c._id || c.id || c.slug) !== targetId));
      setPendingDeleteCategory(null);
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : 'Error deleting category.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
            Category Management
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Organize catalog groupings, navigation hierarchy, and promotional covers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchCategories}
            disabled={isLoading}
            className="p-2.5 bg-surface border border-line rounded-xl text-ink hover:bg-page transition-colors"
            title="Refresh categories"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-brand-ink' : ''}`} />
          </button>
          <button
            onClick={openAddModal}
            className="px-4 py-2.5 bg-brand text-on-primary text-xs font-bold rounded-xl hover:bg-brand-hover transition-colors shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Category</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {categories.map((cat) => (
          <div
            key={cat._id || cat.id || cat.slug}
            className="bg-surface rounded-3xl border border-line shadow-xs overflow-hidden flex flex-col justify-between"
          >
            <div className="relative aspect-video bg-page">
              <Image
                src={cat.image || 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80'}
                alt={cat.name}
                fill
                sizes="(max-width: 640px) 100vw, 25vw"
                className="object-cover"
              />
            </div>

            <div className="p-5 space-y-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-ink">
                  Slug: /{cat.slug}
                </span>
                <h3 className="text-base font-bold text-ink">{cat.name}</h3>
                <p className="text-xs text-muted mt-1 line-clamp-2">{cat.description}</p>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                <span className="font-semibold text-muted">{cat.itemCount ?? 0} Products</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(cat)}
                    className="p-1.5 rounded-lg border border-line hover:text-brand-ink hover:bg-page transition-colors cursor-pointer"
                    title="Edit Category"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteCategory(cat)}
                    className="p-1.5 rounded-lg border border-line hover:text-red-500 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Delete Category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Category Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-line">
            <div className="p-5 bg-page border-b border-line flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">
                  {editingCategory ? 'Edit Category' : 'Create New Category'}
                </h3>
                <p className="text-xs text-muted">
                  {editingCategory ? `Updating ${editingCategory.name}` : 'Add collection to catalog'}
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 text-muted hover:text-ink rounded-xl hover:bg-surface"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              {modalError && (
                <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{modalError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Designer Clutches"
                  className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={formSlug}
                  onChange={(e) => setFormSlug(e.target.value.toLowerCase())}
                  placeholder="designer-clutches"
                  className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm font-mono text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-ink uppercase tracking-wider">
                  Cover Image
                </label>
                {formImage && (
                  <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-line bg-page">
                    <Image src={formImage} alt={formName || 'Category cover'} fill sizes="400px" className="object-cover" />
                    <button
                      type="button"
                      onClick={() => setFormImage('')}
                      className="absolute top-2 right-2 p-1.5 bg-surface/90 text-red-600 rounded-full cursor-pointer shadow-xs"
                      aria-label="Remove cover image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <ImageUploadButton
                  label={formImage ? 'Replace Cover Photo' : 'Upload Cover Photo from Computer'}
                  onUploaded={(urls) => {
                    if (urls[0]) setFormImage(urls[0]);
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Brief description for category banner..."
                  className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-2.5 text-xs font-bold text-muted border border-line rounded-xl hover:bg-page"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-brand hover:bg-brand-hover text-on-primary text-xs font-bold rounded-xl transition-all shadow-md disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : editingCategory ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation Modal */}
      {pendingDeleteCategory && (
        <div className="fixed inset-0 z-50 bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface w-full max-w-md rounded-3xl shadow-2xl border border-line overflow-hidden">
            <div className="p-5 bg-page border-b border-line flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-ink">Delete Category</h3>
                  <p className="text-[11px] text-muted">{pendingDeleteCategory.name}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setPendingDeleteCategory(null)}
                className="p-1.5 text-muted hover:text-ink rounded-xl transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-muted leading-relaxed">
                Are you sure you want to delete <strong className="text-ink">{pendingDeleteCategory.name}</strong>?
              </p>

              {(pendingDeleteCategory.itemCount || 0) > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed">
                  Warning: <strong>{pendingDeleteCategory.itemCount}</strong> products currently use this category. Reassign those products to another category so storefront category links continue working cleanly.
                </div>
              )}

              {deleteError && (
                <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                  {deleteError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setPendingDeleteCategory(null)}
                  className="px-4 py-2 bg-page hover:bg-subtle border border-line text-ink text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDeleteCategory}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-on-primary text-xs font-bold rounded-xl transition-colors shadow-xs"
                >
                  {isDeleting ? 'Deleting...' : 'Delete Category'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
