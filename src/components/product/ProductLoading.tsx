export function ProductGridLoading() {
  return <div role="status" className="catalog-loading">
    <span className="sr-only">Loading products…</span>
    <div aria-hidden="true" className="catalog-product-grid grid grid-cols-2 xl:grid-cols-4 gap-4">
      {Array.from({ length: 4 }, (_, index) => <div className="catalog-skeleton" key={index}><div /><span /><span /></div>)}
    </div>
  </div>;
}

export function ProductDetailLoading() {
  return <div role="status" className="reference-detail max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <span className="sr-only">Loading product…</span>
    <div aria-hidden="true" className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
      <div className="catalog-skeleton"><div /></div>
      <div className="catalog-skeleton"><span /><span /><span /></div>
    </div>
  </div>;
}
