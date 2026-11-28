/** Run with: node --env-file=.env.local --import tsx src/tests/database.test.ts
 * All writes are confined to a newly generated, disposable test database.
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { Product } from '../models/Product';
import { Order } from '../models/Order';

async function main() {
  assert(process.env.MONGODB_URI, 'MONGODB_URI is required');
  const databaseName = `ishara_test_${crypto.randomBytes(8).toString('hex')}`;
  const uri = new URL(process.env.MONGODB_URI);
  uri.pathname = `/${databaseName}`;
  process.env.MONGODB_URI = uri.toString();
  delete process.env.ISHARA_DEMO_MODE;
  await mongoose.connect(uri.toString());
  global.mongooseCache = { conn: mongoose, promise: null };
  try {
    await Promise.all([Product.init(), Order.init()]);
    const { POST } = await import('../app/api/orders/route');
    const product = await Product.create({ title: 'Transaction test', slug: 'transaction-test', category: 'Test', categorySlug: 'test', basePrice: 100, hasVariants: true, totalStock: 6, variants: [{ sku: 'LOW', name: 'Low stock', stock: 1 }, { sku: 'HIGH', name: 'Available', stock: 5, price: 150 }] });
    let requestNumber = 0;
    const submit = (items: unknown[], key = crypto.randomUUID(), expectedTotal?: number) => POST(new NextRequest('http://localhost:3000/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, 'x-forwarded-for': `10.44.0.${++requestNumber}` }, body: JSON.stringify({ expectedTotal, customer: { name: 'Isolated test', phone: '01711223344', address: 'Disposable test address', deliveryZone: 'inside_dhaka' }, items }) }));
    const item = (variantSku: string, quantity: number) => ({ productId: String(product._id), variantSku, quantity });

    assert.equal((await submit([item('LOW', 2)])).status, 409, 'Another variant must not satisfy the stock check');
    assert.equal((await Product.findById(product._id))?.variants[0].stock, 1);
    assert.equal((await submit([item('HIGH', 1), item('LOW', 2)])).status, 409);
    assert.equal((await Product.findById(product._id))?.variants[1].stock, 5, 'Failed multi-item orders must roll back all stock');
    assert.equal(await Order.countDocuments(), 0);
    assert.equal((await submit([item('HIGH', 1)], undefined, 1)).status, 409, 'Do not place an order at a different total than the customer reviewed');
    assert.equal((await Product.findById(product._id))?.variants[1].stock, 5);

    const key = crypto.randomUUID();
    const first = await submit([item('HIGH', 1)], key);
    assert.equal(first.status, 200);
    const firstData = await first.json();
    assert.equal(firstData.order.totalAmount, 220, 'Use the stored variant price plus delivery fee');
    const second = await submit([item('HIGH', 1)], key);
    assert.equal(second.status, 200);
    assert.equal((await second.json()).orderNumber, firstData.orderNumber);
    assert.equal(await Order.countDocuments(), 1, 'Retried requests must not create duplicate orders');
    assert.equal((await Product.findById(product._id))?.variants[1].stock, 4);
    const concurrentKey = crypto.randomUUID();
    const concurrent = await Promise.all([submit([item('HIGH', 1)], concurrentKey), submit([item('HIGH', 1)], concurrentKey)]);
    assert.deepEqual(concurrent.map((response) => response.status), [200, 200]);
    assert.equal(await Order.countDocuments(), 2);
    assert.equal((await Product.findById(product._id))?.variants[1].stock, 3);

    const { PATCH } = await import('../app/api/admin/orders/[id]/route');
    const { signAdminToken, ADMIN_COOKIE_NAME } = await import('../lib/auth');
    const token = signAdminToken({ id: 'test-admin', email: 'test@example.com', name: 'Test admin', role: 'superadmin' });
    const changeStatus = (status: string) => PATCH(new NextRequest('http://localhost:3000/api/admin/orders/test', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Cookie: `${ADMIN_COOKIE_NAME}=${token}` }, body: JSON.stringify({ status }) }), { params: Promise.resolve({ id: firstData.orderNumber }) });
    assert.equal((await changeStatus('cancelled')).status, 200);
    assert.equal((await Product.findById(product._id))?.variants[1].stock, 4);
    assert.equal((await changeStatus('cancelled')).status, 200);
    assert.equal((await Product.findById(product._id))?.variants[1].stock, 4, 'Repeated cancellation must not restore inventory twice');
    assert.equal((await changeStatus('confirmed')).status, 409);
    const simple = await Product.create({ title: 'Simple product', slug: 'simple-test', category: 'Test', categorySlug: 'test', basePrice: 200, hasVariants: false, totalStock: 3, status: 'published' });
    const simpleResponse = await submit([{ productId: String(simple._id), quantity: 2 }]);
    assert.equal(simpleResponse.status, 200, 'A product without variants must produce a valid order');
    const simpleOrder = await simpleResponse.json();
    assert.equal(simpleOrder.order.items[0].variantSku, '');
    assert.equal(simpleOrder.order.subtotal, 400);
    assert.equal((await Product.findById(simple._id))?.totalStock, 1);

    const adminHeaders = { Cookie: `${ADMIN_COOKIE_NAME}=${token}` };
    const { DELETE: archiveProduct } = await import('../app/api/admin/products/[id]/route');
    assert.equal((await archiveProduct(new NextRequest('http://localhost/api/admin/products/test', { method: 'DELETE', headers: adminHeaders }), { params: Promise.resolve({ id: String(simple._id) }) })).status, 200);
    assert.equal((await Product.findById(simple._id))?.status, 'archived');
    const cancelSimple = () => PATCH(new NextRequest('http://localhost/api/admin/orders/test', { method: 'PATCH', headers: { ...adminHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'cancelled' }) }), { params: Promise.resolve({ id: simpleOrder.orderNumber }) });
    assert.equal((await cancelSimple()).status, 200, 'Archiving must preserve cancellation restocking');
    assert.equal((await cancelSimple()).status, 200);
    assert.equal((await Product.findById(simple._id))?.totalStock, 3);
    const { DELETE: deleteOrder } = await import('../app/api/admin/orders/[id]/route');
    assert.equal((await deleteOrder(new NextRequest('http://localhost/api/admin/orders/test', { method: 'DELETE', headers: adminHeaders }))).status, 405);
    assert.ok(await Order.findOne({ orderNumber: simpleOrder.orderNumber }), 'Order history must survive a deletion attempt');

    await Product.insertMany(Array.from({ length: 12 }, (_, index) => ({ title: `Low stock ${index}`, slug: `low-stock-${index}`, category: 'Test', categorySlug: 'test', basePrice: 100, status: 'published', totalStock: 1 })));
    const paidOrder = await Order.findOne({ orderNumber: firstData.orderNumber }).lean();
    assert.ok(paidOrder);
    for (const [index, status, paymentStatus, totalAmount] of [
      [0, 'delivered', 'paid', 500], [1, 'shipped', 'unpaid', 600],
      [2, 'returned', 'paid', 700], [3, 'cancelled', 'paid', 800],
      [4, 'delivered', 'refunded', 900],
    ] as const) {
      const { _id, idempotencyKey, ...snapshot } = paidOrder;
      void _id; void idempotencyKey;
      await Order.create({ ...snapshot, orderNumber: `METRIC-${index}`, status, paymentStatus, totalAmount });
    }
    const { GET: getStats } = await import('../app/api/admin/stats/route');
    const statsResponse = await getStats(new NextRequest('http://localhost/api/admin/stats', { headers: adminHeaders }));
    assert.equal(statsResponse.status, 200);
    const { stats } = await statsResponse.json();
    assert.equal(stats.totalRevenue, 500, 'Unpaid, returned, cancelled and refunded orders are not paid active value');
    assert.equal(stats.returnedAmount, 700);
    assert.equal(stats.outstandingAmount, 820, 'The remaining unpaid variant order plus the unpaid shipment');
    assert.equal(stats.totalOrders, await Order.countDocuments());
    assert.equal(stats.lowStockCount, await Product.countDocuments({ status: 'published', $or: [{ totalStock: { $lte: 10 } }, { 'variants.stock': { $lte: 5 } }] }));
    assert.ok(stats.lowStockCount > 10);
    assert.equal(stats.lowStockItems.length, 10);
    await Product.insertMany(Array.from({ length: 125 }, (_, index) => ({ title: `Catalog item ${index}`, slug: `catalog-${index}`, category: 'Query [special]', categorySlug: 'query-test', basePrice: index + 1, rating: index % 5, reviewsCount: index, salesCount: index, isFeatured: index === 124, status: 'published', totalStock: 1 })));
    await Product.create({ title: 'Hidden catalog item', slug: 'hidden-catalog', category: 'Query [special]', categorySlug: 'query-test', basePrice: 1, status: 'draft' });
    const { GET: getProducts } = await import('../app/api/products/route');
    const catalogRequest = async (query: string) => { const response = await getProducts(new NextRequest('http://localhost/api/products?' + query)); assert.equal(response.status, 200); return response.json(); };
    const pageOne = await catalogRequest('category=query-test&limit=12&sort=price-asc');
    const pageTwo = await catalogRequest('category=query-test&limit=12&page=2&sort=price-asc');
    assert.equal(pageOne.total, 125);
    assert.equal(pageOne.totalPages, 11);
    assert.equal(pageTwo.products[0].basePrice, 13);
    assert.equal(new Set([...pageOne.products, ...pageTwo.products].map((p: { id: string }) => p.id)).size, 24);
    const tail = await catalogRequest('q=Catalog+item+124');
    assert.equal(tail.total, 1);
    const literalCategory = await catalogRequest('q=Query+%5Bspecial%5D&maxPrice=3');
    assert.equal(literalCategory.total, 3, 'Category search is literal, filters apply before pagination, drafts stay private');
    assert.equal((await catalogRequest('category=query-test&sort=rating&limit=1')).products[0].reviewsCount, 124);
    assert.equal((await catalogRequest('category=query-test&sort=featured&limit=1')).products[0].slug, 'catalog-124');
    assert.equal((await catalogRequest('category=query-test&page=9999')).page, 3);
    const { _id: snapshotId, idempotencyKey: snapshotKey, ...orderSnapshot } = paidOrder;
    void snapshotId; void snapshotKey;
    await Order.insertMany(Array.from({ length: 63 }, (_, index) => ({ ...orderSnapshot, orderNumber: `PAGED-${String(index).padStart(3, '0')}`, status: index === 62 ? 'returned' : 'pending', customer: { ...orderSnapshot.customer, name: index === 62 ? 'Needle [literal]' : 'Paging customer' } })));
    const { GET: listOrders } = await import('../app/api/orders/route');
    const orderPage = async (query: string) => { const response = await listOrders(new NextRequest('http://localhost/api/orders?' + query, { headers: adminHeaders })); assert.equal(response.status, 200); return response.json(); };
    const firstOrders = await orderPage('q=PAGED-&limit=25');
    const nextOrders = await orderPage('q=PAGED-&limit=25&page=2');
    assert.equal(firstOrders.total, 63);
    assert.equal(firstOrders.totalPages, 3);
    assert.equal(new Set([...firstOrders.orders, ...nextOrders.orders].map((order: { orderNumber: string }) => order.orderNumber)).size, 50);
    assert.equal((await orderPage('q=Needle+%5Bliteral%5D&status=returned')).total, 1);
    assert.equal((await orderPage('q=no-matching-order')).total, 0);
    assert.equal((await listOrders(new NextRequest('http://localhost/api/orders?limit=1000', { headers: adminHeaders }))).status, 400);
    assert.equal((await listOrders(new NextRequest('http://localhost/api/orders'))).status, 401);
    assert.equal((await catalogRequest('includeUnpublished=1&limit=1')).total, await Product.countDocuments({ status: 'published' }), 'Anonymous callers cannot include drafts');
    const staffProducts = await getProducts(new NextRequest('http://localhost/api/products?includeUnpublished=1&limit=25&page=2', { headers: adminHeaders }));
    const staffData = await staffProducts.json();
    assert.equal(staffData.total, await Product.countDocuments());
    assert.equal(staffData.page, 2);
    assert.equal(staffData.products.length, 25);
    console.log('✓ Isolated MongoDB: order/inventory regressions, financial totals, public/admin catalog pagination, order pagination beyond 50, literal search and access control');
  } finally {
    // Never drop a supplied store database: validate our freshly generated name.
    assert(/^ishara_test_[0-9a-f]{16}$/.test(databaseName));
    assert.equal(mongoose.connection.name, databaseName);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    console.log('✓ Removed the disposable test database');
  }
}

main().catch((error) => { console.error(error instanceof Error ? error.message : 'Database tests failed'); process.exitCode = 1; });
