'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Filter, SlidersHorizontal, ArrowUpDown, X, Search } from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';
import { ProductGridLoading } from '@/components/product/ProductLoading';
import PageIntro from '@/components/layout/PageIntro';
import { CATEGORIES } from '@/data/mockProducts';
import { Product } from '@/types';

function ShopContent() {
  const searchParams = useSearchParams();

  const [catalog, setCatalog] = useState<{ key: string; products: Product[]; total: number; page: number; totalPages: number; catalogTotal: number; priceCeiling: number } | null>(null);
  const [categoriesList, setCategoriesList] = useState(CATEGORIES);

  const selectedCategory = searchParams.get('category') || 'all';
  const sortBy = searchParams.get('sort') || 'featured';
  const searchQuery = searchParams.get('q') || '';
  const priceCeiling = catalog?.priceCeiling || 10000;
  const priceParam = searchParams.get('maxPrice');
  const maxPrice = priceParam !== null && Number.isFinite(Number(priceParam)) && Number(priceParam) >= 0 ? Number(priceParam) : priceCeiling;
  const [failedKey, setFailedKey] = useState('');
  const [fetchVersion, setFetchVersion] = useState(0);

  const params = new URLSearchParams();
  for (const key of ['category', 'q', 'sort', 'maxPrice', 'page']) {
    const value = searchParams.get(key);
    if (value) params.set(key, value);
  }
  params.set('limit', '12');
  const apiQuery = params.toString();
  const requestKey = apiQuery + '&attempt=' + fetchVersion;
  const loadError = failedKey === requestKey;
  const isUpdating = catalog?.key !== requestKey && !loadError;
  const isLoading = !catalog && !loadError;
  const filteredProducts = catalog?.products || [];
  const setMaxPrice = (price: number | null) => updateFilters({ maxPrice: price === null ? '' : String(price) });
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const filterDialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMobileFilterOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => Array.from(filterDialog.current?.querySelectorAll<HTMLElement>('button, input, select, a[href]') || []);
    focusable()[0]?.focus();
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsMobileFilterOpen(false);
      if (event.key !== 'Tab') return;
      const elements = focusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
      previousFocus?.focus({ preventScroll: true });
    };
  }, [isMobileFilterOpen]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch('/api/products?' + apiQuery, { signal: controller.signal })
        .then(async (res) => { const data = await res.json(); if (!res.ok || !data.success) throw new Error('Products unavailable'); return data; })
        .then((data) => { if (!controller.signal.aborted) { setCatalog({ ...data, key: requestKey }); setFailedKey(''); } })
        .catch(() => { if (!controller.signal.aborted) setFailedKey(requestKey); });
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [apiQuery, requestKey]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/categories', { signal: controller.signal })
      .then((res) => res.ok ? res.json() : null)
      .then((data) => { if (!controller.signal.aborted && data?.success) setCategoriesList(data.categories); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  function updateFilters(values: Record<string, string>) {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(values)) {
      if (!value || (key === 'category' && value === 'all') || (key === 'sort' && value === 'featured')) params.delete(key);
      else params.set(key, value);
    }
    if (!('page' in values)) params.delete('page');
    const query = params.toString();
    window.history.replaceState(null, '', query ? `/shop?${query}` : '/shop');
  }
  const setSearchQuery = (q: string) => updateFilters({ q });
  const setSortBy = (sort: string) => updateFilters({ sort });
  function resetFilters() {
    updateFilters({ category: '', q: '', sort: '', maxPrice: '' });
  }

  const handleCategorySelect = (slug: string) => {
    updateFilters({ category: slug });
  };

  return (
    <div className="studio-shop reference-page">
      <div className="mb-8 border-b border-line pb-6">
        <PageIntro
          page="Shop"
          eyebrow="THE ISHARA COLLECTION"
          title="Find your style."
          accent="Make it yours."
          description="Browse dresses, beauty and accessories — easy 1-step checkout with Cash on Delivery across Bangladesh."
        />

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-4">
          <button
            onClick={() => handleCategorySelect('all')}
            aria-pressed={selectedCategory === 'all'}
            className={`px-4 py-2 rounded-full text-xs font-semibold shrink-0 border border-transparent transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-brand text-on-primary shadow-xs'
                : 'bg-surface text-ink border border-line hover:bg-subtle'
            }`}
          >
            All Items ({catalog?.catalogTotal ?? 0})
          </button>
          {categoriesList.map((cat) => (
            <button
              key={cat.id || cat.slug}
              onClick={() => handleCategorySelect(cat.slug)}
              aria-pressed={selectedCategory === cat.slug}
              className={`px-4 py-2 rounded-full text-xs font-semibold shrink-0 border border-transparent transition-colors cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-brand text-on-primary shadow-xs'
                  : 'bg-surface text-ink border border-line hover:bg-subtle'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="catalog-controls bg-surface p-4 rounded-2xl border border-line shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="catalog-search">
          <Search size={16} />
          <input
            aria-label="Search this collection"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search products…"
          />
        </div>
        <span role="status" aria-live="polite" className="text-xs font-semibold text-muted">
          {isUpdating ? (
            'Updating collection…'
          ) : loadError ? (
            'Collection unavailable'
          ) : (
            <>
              Showing{' '}
              <strong className="text-ink">
                {catalog?.total ? (catalog.page - 1) * 12 + 1 + '–' + ((catalog.page - 1) * 12 + filteredProducts.length) : '0'}
              </strong>{' '}
              of {catalog?.total ?? 0} products
            </>
          )}
        </span>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileFilterOpen(true)}
            className="lg:hidden px-3 py-2 bg-subtle border border-line rounded-xl text-xs font-semibold text-ink flex items-center gap-1.5"
          >
            <Filter className="w-3.5 h-3.5 text-brand-ink" />
            <span>Filters</span>
          </button>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-muted" />
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-subtle border border-line text-xs py-2 px-3 rounded-xl font-medium text-ink focus:outline-none focus:border-brand cursor-pointer"
            >
              <option value="featured">Featured First</option>
              <option value="bestseller">Best Selling</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="hidden lg:block space-y-6">
          <div className="bg-surface p-6 rounded-2xl border border-line shadow-xs space-y-6 sticky top-28">
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <span className="text-sm font-bold text-ink flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-brand-ink" />
                Filters
              </span>
              {(selectedCategory !== 'all' || maxPrice < priceCeiling || searchQuery || sortBy !== 'featured') && (
                <button onClick={resetFilters} className="text-xs text-brand-ink font-semibold hover:underline cursor-pointer">
                  Reset
                </button>
              )}
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-ink uppercase tracking-wider block">
                Max Price: ৳{maxPrice.toLocaleString()}
              </label>
              <input
                type="range"
                min="0"
                max={priceCeiling}
                aria-label="Maximum price"
                step="250"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-brand cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-muted">
                <span>৳0</span>
                <span>৳{priceCeiling.toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-line">
              <label className="text-xs font-bold text-ink uppercase tracking-wider block">Categories</label>
              <div className="space-y-1.5">
                <button
                  onClick={() => handleCategorySelect('all')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                    selectedCategory === 'all' ? 'bg-subtle text-brand-ink font-bold' : 'text-muted hover:bg-subtle'
                  }`}
                >
                  All Products
                </button>
                {categoriesList.map((cat) => (
                  <button
                    key={cat.id || cat.slug}
                    onClick={() => handleCategorySelect(cat.slug)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                      selectedCategory === cat.slug ? 'bg-subtle text-brand-ink font-bold' : 'text-muted hover:bg-subtle'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <div className="catalog-results lg:col-span-3" aria-busy={isUpdating}>
          <div className="catalog-active-filters flex flex-wrap items-center gap-2">
            {selectedCategory !== 'all' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-brand-soft text-brand-ink border border-brand-soft">
                Category: {categoriesList.find((c) => c.slug === selectedCategory)?.name || selectedCategory}
                <button aria-label="Remove category filter" onClick={() => handleCategorySelect('all')}>
                  <X className="w-3.5 h-3.5 hover:text-brand-hover" />
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-brand-soft text-brand-ink border border-brand-soft">
                Keyword: {searchQuery}
                <button aria-label="Clear search" onClick={() => setSearchQuery('')}>
                  <X className="w-3.5 h-3.5 hover:text-brand-hover" />
                </button>
              </span>
            )}
          </div>

          {priceParam !== null && (
            <div className="mb-4 text-xs text-muted">
              Maximum price: ৳{maxPrice.toLocaleString()}{' '}
              <button className="text-brand-ink underline ml-2" onClick={() => setMaxPrice(null)}>
                Remove price filter
              </button>
            </div>
          )}

          {isLoading ? (
            <ProductGridLoading />
          ) : loadError ? (
            <div role="alert" className="text-center py-16">
              <h3>We couldn’t load the collection.</h3>
              <div className="flex flex-wrap justify-center gap-4 mt-5">
                <button className="studio-button" onClick={() => setFetchVersion((value) => value + 1)}>
                  Try again
                </button>
                <button className="text-sm text-brand-ink underline" onClick={resetFilters}>
                  Reset filters
                </button>
              </div>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div
              inert={isUpdating}
              className={`catalog-product-grid grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 transition-opacity ${
                isUpdating ? 'opacity-50' : ''
              }`}
            >
              {filteredProducts.map((product) => (
                <ProductCard key={product.id || product.slug} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-surface rounded-3xl border border-line p-8 space-y-4">
              <div className="w-16 h-16 bg-brand-soft rounded-full flex items-center justify-center mx-auto text-brand-ink">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-ink">No Products Found</h3>
              <p className="text-xs text-muted max-w-sm mx-auto">
                No products match your current filters. Try adjusting the price range or resetting categories.
              </p>
              <button
                onClick={resetFilters}
                className="px-5 py-2.5 bg-brand text-on-primary text-xs font-bold rounded-xl hover:bg-brand-hover transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          )}

          {!loadError && catalog && catalog.totalPages > 1 && (
            <nav aria-label="Product pages" className="flex flex-wrap justify-center items-center gap-4 mt-8 text-sm">
              <button
                disabled={isUpdating || catalog.page <= 1}
                onClick={() => updateFilters({ page: String(catalog.page - 1) })}
                className="border border-line bg-surface rounded-xl px-4 py-3 disabled:opacity-40"
              >
                Previous
              </button>
              <span>
                Page {catalog.page} of {catalog.totalPages}
              </span>
              <button
                disabled={isUpdating || catalog.page >= catalog.totalPages}
                onClick={() => updateFilters({ page: String(catalog.page + 1) })}
                className="border border-line bg-surface rounded-xl px-4 py-3 disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </div>
      </div>

      {isMobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 bg-overlay/60 backdrop-blur-xs lg:hidden flex justify-end"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsMobileFilterOpen(false);
          }}
        >
          <div
            ref={filterDialog}
            role="dialog"
            aria-modal="true"
            aria-label="Filter products"
            className="catalog-filter-panel w-full max-w-xs bg-surface h-full p-6 space-y-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <span className="text-base font-bold text-ink flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-brand-ink" />
                Filter Products
              </span>
              <button aria-label="Close filters" onClick={() => setIsMobileFilterOpen(false)} className="p-1 text-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ink uppercase tracking-wider block">Search</label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search products in filters"
                placeholder="Product title..."
                className="w-full px-3 py-2 bg-subtle border border-line rounded-xl text-xs text-ink"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ink uppercase tracking-wider block">
                Max Price: ৳{maxPrice.toLocaleString()}
              </label>
              <input
                type="range"
                min="0"
                max={priceCeiling}
                aria-label="Maximum price"
                step="250"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-brand"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-line">
              <label className="text-xs font-bold text-ink uppercase tracking-wider block">Category</label>
              <div className="space-y-1">
                <button
                  onClick={() => {
                    handleCategorySelect('all');
                    setIsMobileFilterOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs ${
                    selectedCategory === 'all' ? 'bg-brand text-on-primary font-bold' : 'text-muted'
                  }`}
                >
                  All Products
                </button>
                {categoriesList.map((cat) => (
                  <button
                    key={cat.id || cat.slug}
                    onClick={() => {
                      handleCategorySelect(cat.slug);
                      setIsMobileFilterOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs ${
                      selectedCategory === cat.slug ? 'bg-brand text-on-primary font-bold' : 'text-muted'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              {(selectedCategory !== 'all' || maxPrice < priceCeiling || searchQuery || sortBy !== 'featured') && (
                <button
                  type="button"
                  onClick={() => {
                    resetFilters();
                    setIsMobileFilterOpen(false);
                  }}
                  className="px-4 py-3 bg-page border border-line text-ink text-xs font-bold rounded-xl"
                >
                  Reset
                </button>
              )}
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="flex-1 py-3 bg-brand text-on-primary text-xs font-bold rounded-xl shadow-md"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-muted">
          Loading Ishara Collections...
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
