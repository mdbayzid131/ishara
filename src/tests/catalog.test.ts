import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { PRODUCTS } from '../data/mockProducts';
import { parseProductQuery, paginateProducts } from '../lib/product-query';
import { selectHomeCollections } from '../lib/home-collections';

export async function runCatalogTests() {
  const fixture = PRODUCTS[0];
  const products = Array.from({ length: 137 }, (_, i) => ({ ...fixture, id: String(i).padStart(3, '0'), slug: `item-${i}`, title: `Item ${i}`, description: '', shortDescription: '', category: 'Test collection', categorySlug: 'test', basePrice: i, rating: i % 5, reviewsCount: i, salesCount: i, isFeatured: i === 136, status: 'published' as const, hasVariants: false, totalStock: 1, badge: '' }));
  const query = (value: string) => { const result = parseProductQuery(new URLSearchParams(value)); assert.ok(result.success); return result.data; };
  const first = paginateProducts(products, query('limit=12&sort=price-asc'));
  const second = paginateProducts(products, query('limit=12&page=2&sort=price-asc'));
  assert.equal(first.total, 137);
  assert.equal(first.totalPages, 12);
  assert.equal(second.products[0].basePrice, 12);
  assert.equal(new Set([...first.products, ...second.products].map((p) => p.id)).size, 24);
  assert.equal(paginateProducts(products, query('q=Item+136')).products[0].id, '136', 'Search must reach beyond the first 100 items');
  assert.equal(paginateProducts(products, query('q=test+collection&maxPrice=2')).total, 3);
  assert.equal(paginateProducts(products, query('sort=featured')).products[0].id, '136');
  assert.equal(paginateProducts(products, query('sort=rating')).products[0].id, '134');
  assert.equal(paginateProducts(products, query('page=999999')).page, 3);
  for (const invalid of ['page=0', 'page=1.5', 'limit=101', 'maxPrice=-1', 'sort=unknown']) assert.equal(parseProductQuery(new URLSearchParams(invalid)).success, false);

  const preview = { ...products[0], id: 'preview', badge: 'Studio preview', totalStock: 0 };
  const soldOut = { ...products[0], id: 'sold', totalStock: 0 };
  const variantSoldOut = { ...products[0], id: 'variant-sold', hasVariants: true, variants: [{ ...fixture.variants[0], stock: 0 }] };
  const home = selectHomeCollections([preview, soldOut, variantSoldOut, ...products]);
  assert.equal(home.collection.length, 6);
  assert.ok(home.collection.every((p) => p.badge !== 'Studio preview' && p.totalStock > 0));
  assert.deepEqual(home.secondary.map((p) => p.id), ['preview']);
  assert.equal(home.secondaryPreview, true);
  assert.equal(selectHomeCollections([preview]).previewOnly, true);
  assert.equal(selectHomeCollections([preview]).secondary.length, 0, 'Do not duplicate preview products between homepage sections');

  const previousDemo = process.env.ISHARA_DEMO_MODE;
  process.env.ISHARA_DEMO_MODE = '1';
  try {
    const { GET } = await import('../app/api/products/route');
    const response = await GET(new NextRequest('http://localhost/api/products?limit=2&page=2&sort=price-asc'));
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.count, 2);
    assert.equal(data.page, 2);
    assert.ok(data.total > data.count);
    assert.equal((await GET(new NextRequest('http://localhost/api/products?page=-1'))).status, 400);
  } finally {
    if (previousDemo === undefined) delete process.env.ISHARA_DEMO_MODE;
    else process.env.ISHARA_DEMO_MODE = previousDemo;
  }
  console.log('✓ Catalog: pagination beyond 100, search, price/sort validation, preview separation and demo API parity');
}
