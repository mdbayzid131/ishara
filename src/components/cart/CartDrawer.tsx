'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from '@/components/product/ProductImage';
import { usePathname } from 'next/navigation';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';

export default function CartDrawer() {
  const pathname = usePathname();
  const { settings } = useStore();
  const FREE_SHIPPING_THRESHOLD = settings.freeShippingThreshold;
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    subtotal,
    totalItems,
  } = useCart();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isCartOpen || pathname?.startsWith('/admin')) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, [tabindex="0"]') || []);
    focusable()[0]?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsCartOpen(false);
      if (event.key !== 'Tab') return;
      const elements = focusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
      previousFocus?.focus();
    };
  }, [isCartOpen, pathname, setIsCartOpen]);

  if (pathname?.startsWith('/admin')) return null;
  if (!isCartOpen) return null;

  const freeShippingDifference = FREE_SHIPPING_THRESHOLD - subtotal;
  const freeShippingProgress = Math.min(100, Math.round((subtotal / (FREE_SHIPPING_THRESHOLD || 1)) * 100));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        onClick={() => setIsCartOpen(false)}
        className="cart-backdrop fixed inset-0 bg-overlay/40 backdrop-blur-xs"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="cart-title" className="cart-panel w-screen max-w-md bg-surface shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-brand-ink" />
              <h2 id="cart-title" className="text-lg font-bold text-ink">Your Shopping Bag</h2>
              <span className="text-xs bg-brand-soft text-brand-ink px-2 py-0.5 rounded-full font-semibold">
                {totalItems} {totalItems === 1 ? 'item' : 'items'}
              </span>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 text-muted hover:text-ink rounded-full hover:bg-subtle transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Meter */}
          <div className="bg-brand-soft p-3.5 border-b border-line text-xs">
            {freeShippingDifference > 0 ? (
              <p className="text-muted flex items-center gap-1.5 font-medium">
                <Truck className="w-4 h-4 text-brand-ink shrink-0" />
                <span>
                  Add <span className="font-bold text-brand-ink">৳{freeShippingDifference.toLocaleString()}</span> more for FREE delivery inside Dhaka.
                </span>
              </p>
            ) : (
              <p className="text-emerald-700 flex items-center gap-1.5 font-bold">
                🎉 Free delivery unlocked inside Dhaka!
              </p>
            )}
            <div className="w-full bg-subtle h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-brand h-full rounded-full transition-all duration-300"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-full bg-subtle flex items-center justify-center text-brand-ink mb-4">
                  <ShoppingBag className="w-8 h-8 opacity-60" />
                </div>
                <h3 className="text-base font-semibold text-ink">Your bag is empty</h3>
                <p className="text-xs text-muted mt-1 max-w-xs">
                  Browse our latest dresses, jewelry, handbags, and beauty essentials.
                </p>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="mt-6 px-6 py-2.5 bg-brand text-on-primary text-xs font-semibold rounded-full hover:bg-brand-hover transition-all shadow-sm"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              items.map((item, idx) => (
                <div
                  key={item.sku || `${item.productId}-${idx}`}
                  className="flex gap-4 p-3 rounded-xl border border-line bg-subtle/40 relative group"
                >
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-surface shrink-0 border border-line">
                    <Image
                      src={item.image || '/images/ishara-logo.png'}
                      alt={item.title || 'Cart product'}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="text-xs font-semibold text-ink line-clamp-2">
                          {item.title}
                        </h4>
                        <button
                          onClick={() => removeFromCart(item.sku)}
                          className="text-muted hover:text-red-500 transition-colors p-1"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {item.variantName && (
                        <p className="text-[11px] text-muted font-medium mt-0.5">
                          Option: {item.variantName}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-1 border-t border-line/60">
                      <div className="flex items-center border border-line rounded-lg bg-surface">
                        <button
                          onClick={() => updateQuantity(item.sku, item.quantity - 1)}
                          className="p-2.5 hover:text-brand-ink text-muted"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-semibold text-ink">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.sku, item.quantity + 1)}
                          disabled={item.quantity >= item.maxStock}
                          className="p-2.5 hover:text-brand-ink text-muted"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-bold text-brand-ink">
                          ৳{(item.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Action */}
          {items.length > 0 && (
            <div className="p-4 sm:p-6 border-t border-line bg-surface space-y-3">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span className="font-semibold text-ink">৳{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Delivery Charge</span>
                  <span className="text-emerald-700 font-medium">Calculated at Checkout</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-ink pt-2 border-t border-line">
                  <span>Items total · delivery extra</span>
                  <span className="text-brand-ink text-base">৳{subtotal.toLocaleString()}</span>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/checkout"
                  onClick={() => setIsCartOpen(false)}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-brand hover:bg-brand-hover text-on-primary font-semibold text-sm rounded-xl transition-all shadow-md hover:shadow-lg active:scale-[0.99]"
                >
                  <span>Proceed to Checkout (Cash on Delivery)</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <p className="text-[11px] text-center text-muted mt-2">
                  🔒 No advance payment needed. Pay cash when your order arrives.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
