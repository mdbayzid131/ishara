'use client';

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || '';

let activePixelId = '';
const pending: { name: string; parameters?: Record<string, unknown> }[] = [];
export function trackingAllowed(path: string) {
  return !/^\/(admin|order-success|track-order)(\/|$)/.test(path);
}
export function initializePixel(id: string) {
  if (typeof window === 'undefined' || !/^\d{5,25}$/.test(id) || !trackingAllowed(window.location.pathname)) return false;
  if (activePixelId) return activePixelId === id;
  if (!window.fbq) {
    const queue: unknown[][] = [];
    const stub = (...args: unknown[]) => { const fn = stub as typeof stub & { callMethod?: (...values: unknown[]) => void }; if (fn.callMethod) fn.callMethod(...args); else queue.push(args); };
    Object.assign(stub, { queue, push: stub, loaded: true, version: '2.0' });
    window.fbq = stub; window._fbq = stub;
  }
  activePixelId = id;
  window.fbq('init', id);
  for (const event of pending.splice(0)) window.fbq('track', event.name, event.parameters);
  return true;
}
export function trackPixelEvent(eventName: string, parameters?: Record<string, unknown>, eventId?: string): boolean {
  if (typeof window === 'undefined' || !trackingAllowed(window.location.pathname)) return false;
  if (window.fbq && activePixelId) {
    try { window.fbq('track', eventName, parameters, eventId ? { eventID: eventId } : undefined); return true; } catch { return false; }
  }
  if (eventName !== 'Purchase' && pending.length < 50) pending.push({ name: eventName, parameters });
  return false;
}
export function trackPixelCustom(eventName: string, parameters?: Record<string, unknown>) {
  if (typeof window !== 'undefined' && window.fbq && activePixelId && trackingAllowed(window.location.pathname)) window.fbq('trackCustom', eventName, parameters);
}

export function trackViewContent(product: {
  id?: string;
  slug?: string;
  title: string;
  price: number;
  category?: string;
}) {
  trackPixelEvent('ViewContent', {
    content_name: product.title,
    content_category: product.category || 'Accessories',
    content_ids: [product.slug || product.id || 'ishara-item'],
    content_type: 'product',
    value: product.price,
    currency: 'BDT',
  });
}

export function trackAddToCart(item: {
  title: string;
  sku?: string;
  price: number;
  quantity: number;
}) {
  trackPixelEvent('AddToCart', {
    content_name: item.title,
    content_ids: [item.sku || item.title],
    content_type: 'product',
    value: item.price * item.quantity,
    currency: 'BDT',
  });
}

export function trackInitiateCheckout(itemsCount: number, subtotal: number) {
  trackPixelEvent('InitiateCheckout', {
    num_items: itemsCount,
    value: subtotal,
    currency: 'BDT',
  });
}

const purchases = new Set<string>();
export function trackPurchase(order: {
  orderNumber: string;
  totalAmount: number;
  itemsCount: number;
}) {
  if (typeof window === 'undefined') return;
  const key = 'ishara_purchase_' + order.orderNumber;
  try { if (sessionStorage.getItem(key)) return; } catch { /* Memory deduplication still applies. */ }
  if (purchases.has(order.orderNumber)) return;
  const sent = trackPixelEvent('Purchase', {
    content_type: 'product',
    content_name: `Order ${order.orderNumber}`,
    value: order.totalAmount,
    currency: 'BDT',
    num_items: order.itemsCount,
  }, 'purchase-' + order.orderNumber);
  if (sent) { purchases.add(order.orderNumber); try { sessionStorage.setItem(key, '1'); } catch { /* Storage is optional. */ } }
}
