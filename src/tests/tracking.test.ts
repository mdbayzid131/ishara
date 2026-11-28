import assert from 'node:assert/strict';
import { initializePixel, trackPixelEvent, trackPurchase, trackingAllowed } from '../lib/tracking/pixel';

export function runTrackingTests() {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const calls: unknown[][] = [];
  const store = new Map<string, string>();
  const location = { pathname: '/checkout' };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { location, fbq: (...args: unknown[]) => calls.push(args) } });
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: (key: string) => store.get(key), setItem: (key: string, value: string) => store.set(key, value) } });
  try {
    assert.equal(initializePixel('invalid<script>'), false);
    trackPixelEvent('ViewContent', { content_ids: ['verified-product'] });
    assert.equal(initializePixel('123456789'), true);
    assert.equal(initializePixel('123456789'), true);
    assert.equal(calls.filter((call) => call[0] === 'init').length, 1);
    assert.equal(calls.filter((call) => call[1] === 'ViewContent').length, 1);
    const order = { orderNumber: 'TRACK-TEST', totalAmount: 200, itemsCount: 2 };
    trackPurchase(order); trackPurchase(order);
    const purchases = calls.filter((call) => call[1] === 'Purchase');
    assert.equal(purchases.length, 1);
    assert.deepEqual(purchases[0][3], { eventID: 'purchase-TRACK-TEST' });
    for (const path of ['/admin', '/admin/orders', '/order-success/ORDER', '/track-order']) {
      location.pathname = path;
      assert.equal(trackingAllowed(path), false);
      const before = calls.length;
      trackPixelEvent('PageView'); trackPurchase({ ...order, orderNumber: path });
      assert.equal(calls.length, before, 'Private routes must not emit events');
    }
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow); else Reflect.deleteProperty(globalThis, 'window');
    if (originalStorage) Object.defineProperty(globalThis, 'sessionStorage', originalStorage); else Reflect.deleteProperty(globalThis, 'sessionStorage');
  }
  console.log('✓ Tracking: validated initialization, queued content, purchase deduplication/event ID and private-route exclusion (no network)');
}
