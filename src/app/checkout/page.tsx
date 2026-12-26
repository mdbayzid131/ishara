'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from '@/components/product/ProductImage';
import Link from 'next/link';
import {
  Truck,
  CreditCard,
  Lock,
  ArrowRight,
  ShoppingBag,
  AlertCircle,
  Tag,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { DELIVERY_ZONES } from '@/config/delivery';
import { DeliveryZoneId } from '@/types';
import { normalizePhone } from '@/lib/phone';
import { useStore } from '@/context/StoreContext';
import { useCustomer } from '@/context/CustomerContext';
import { getStoredUtmParams, clearStoredUtmParams } from '@/lib/tracking/utm';
import { trackInitiateCheckout, trackPurchase } from '@/lib/tracking/pixel';

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart, isHydrated, setIsCartOpen } = useCart();
  const { settings } = useStore();
  const { customer } = useCustomer();

  const [nameInput, setName] = useState<string | null>(null);
  const [phoneInput, setPhone] = useState<string | null>(null);
  const [emailInput, setEmail] = useState<string | null>(null);
  const [addressInput, setAddress] = useState<string | null>(null);
  const [deliveryZoneInput, setDeliveryZone] = useState<DeliveryZoneId | null>(null);
  const [notes, setNotes] = useState('');

  const name = nameInput ?? customer?.name ?? '';
  const phone = phoneInput ?? customer?.phone ?? '';
  const email = emailInput ?? customer?.email ?? '';
  const address = addressInput ?? customer?.defaultAddress ?? '';
  const deliveryZone: DeliveryZoneId = deliveryZoneInput ?? customer?.defaultDeliveryZone ?? 'inside_dhaka';

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const zones = DELIVERY_ZONES.map((zone) => ({
    ...zone,
    fee: zone.id === 'inside_dhaka' ? settings.insideDhakaFee : settings.outsideDhakaFee,
  }));

  const quoteKey = JSON.stringify({
    items: items.map((item) => ({
      productId: item.productSlug || item.productId,
      variantSku: item.variantId ? item.sku : '',
      quantity: item.quantity,
    })),
    deliveryZone,
    promoCode: appliedPromo,
  });

  const [quote, setQuote] = useState<{
    key: string;
    canOrder: boolean;
    subtotal: number;
    deliveryFee: number;
    discount: number;
    promoCode?: string;
    promoError?: string;
    totalAmount: number;
    isFreeShipping: boolean;
    items: {
      productId: string;
      variantSku: string;
      title: string;
      variantName: string;
      image: string;
      quantity: number;
      itemTotal: number;
    }[];
  } | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const submitLock = useRef(false);
  const requestKey = useRef('');
  const requestFingerprint = useRef('');

  const selectedZoneObj = zones.find((zone) => zone.id === deliveryZone) || zones[0];
  const quoteReady = quote?.key === quoteKey;
  const isFreeShipping = quoteReady
    ? quote.isFreeShipping
    : subtotal >= settings.freeShippingThreshold && deliveryZone === 'inside_dhaka';
  const deliveryFee = quoteReady ? quote.deliveryFee : isFreeShipping ? 0 : selectedZoneObj.fee;
  const verifiedSubtotal = quoteReady ? quote.subtotal : subtotal;
  const discount = quoteReady ? quote.discount || 0 : 0;
  const grandTotal = quoteReady ? quote.totalAmount : Math.max(0, subtotal - discount) + deliveryFee;
  const summaryItems = quoteReady
    ? quote.items
    : items.map((item) => ({
        ...item,
        variantSku: item.variantId ? item.sku : '',
        itemTotal: item.price * item.quantity,
      }));

  React.useEffect(() => {
    if (!isHydrated || !items.length) return;
    const controller = new AbortController();
    fetch('/api/checkout/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: quoteKey,
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not verify your bag.');
        return data;
      })
      .then((data) => {
        setQuote({ key: quoteKey, ...data.quote });
        setQuoteError('');
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setQuoteError(error.message || 'Could not verify your bag. Please retry.');
      });
    return () => controller.abort();
  }, [quoteKey, isHydrated, items.length, quoteAttempt]);

  React.useEffect(() => {
    if (items.length > 0) {
      trackInitiateCheckout(items.length, subtotal);
    }
  }, [items.length, subtotal]);

  const handleApplyPromo = () => {
    setAppliedPromo(promoInput.trim().toUpperCase());
  };

  const handleRemovePromo = () => {
    setPromoInput('');
    setAppliedPromo('');
  };

  const showValidationError = (msg: string) => {
    setErrorMessage(msg);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current || !quoteReady || !quote.canOrder) return;
    setErrorMessage('');

    if (name.trim().length < 2) {
      showValidationError('Please enter your full name.');
      return;
    }
    const cleanPhone = normalizePhone(phone);
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      showValidationError('Please enter a valid 11-digit Bangladeshi mobile number (e.g. 01711223344).');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showValidationError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (!address.trim() || address.trim().length < 8) {
      showValidationError('Please provide your complete delivery address (House, Road, Area, Thana/City).');
      return;
    }
    if (!isHydrated || items.length === 0) {
      showValidationError('Your cart is empty. Please add items before placing an order.');
      return;
    }

    submitLock.current = true;
    setIsSubmitting(true);

    try {
      const payload = {
        expectedTotal: grandTotal,
        promoCode: quote?.promoCode || undefined,
        customer: {
          name: name.trim(),
          phone: cleanPhone,
          email: email.trim() || undefined,
          address: address.trim(),
          deliveryZone,
          notes: notes.trim(),
        },
        items: items.map((i) => ({
          productId: i.productSlug || i.productId,
          variantSku: i.variantId ? i.sku : '',
          quantity: i.quantity,
        })),
        marketing: getStoredUtmParams(),
      };

      const fingerprint = JSON.stringify(payload);
      if (requestFingerprint.current !== fingerprint) {
        requestKey.current = crypto.randomUUID();
        requestFingerprint.current = fingerprint;
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': requestKey.current },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (res.status === 409) {
          setQuote(null);
          setQuoteAttempt((value) => value + 1);
        }
        setErrorMessage(
          data.error || 'An error occurred while placing your order. Please check your information and try again.'
        );
        submitLock.current = false;
        setIsSubmitting(false);
        return;
      }

      const { orderNumber, accessToken, order } = data;

      trackPurchase({
        orderNumber,
        totalAmount: order.totalAmount,
        itemsCount:
          order.items?.reduce((count: number, item: { quantity: number }) => count + item.quantity, 0) || 1,
      });
      clearStoredUtmParams();

      try {
        sessionStorage.setItem(`order_${orderNumber}`, JSON.stringify(order));
        sessionStorage.setItem(`order_token_${orderNumber}`, accessToken);
      } catch {
        // Confirmation remains available through the access token URL.
      }

      clearCart();
      router.push(`/order-success/${orderNumber}?token=${accessToken}`);
    } catch (err) {
      console.error('Checkout error:', err);
      setErrorMessage('A network error occurred while connecting to our server. Please try again or WhatsApp us.');
      setIsSubmitting(false);
      submitLock.current = false;
    }
  };

  if (!isHydrated || (items.length === 0 && isSubmitting)) {
    return (
      <div role="status" className="p-16 text-center">
        {isSubmitting ? 'Confirming your order…' : 'Loading your bag…'}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-brand-soft text-brand-ink mx-auto flex items-center justify-center">
          <ShoppingBag className="w-8 h-8 opacity-70" />
        </div>
        <h2 className="text-2xl font-bold text-ink">Your Shopping Bag is Empty</h2>
        <p className="text-xs sm:text-sm text-muted">
          You have no items in your bag yet. Pick an item to order with Cash on Delivery.
        </p>
        <Link
          href="/shop"
          className="inline-block mt-4 px-6 py-3 bg-brand text-on-primary text-xs font-bold rounded-full hover:bg-brand-hover transition-colors"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-subtle pt-6 pb-32 sm:pt-12 lg:pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="text-xs font-bold text-brand-ink uppercase tracking-wider">
            Fast 1-Step Checkout
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-ink mt-1">
            Cash on Delivery Checkout
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            {customer ? (
              <>
                Signed in as <strong className="text-ink">{customer.name}</strong> · Your saved details are pre-filled.
              </>
            ) : (
              <>
                No account or advance payment needed.{' '}
                <Link href="/login" className="text-brand-ink font-semibold hover:underline">
                  Sign in
                </Link>{' '}
                for faster checkout & order history.
              </>
            )}
          </p>
        </div>

        {(errorMessage || quoteError) && (
          <div role="alert" className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage || quoteError}</span>
            {quoteError && (
              <button
                type="button"
                className="underline font-bold shrink-0"
                onClick={() => {
                  setQuoteError('');
                  setQuote(null);
                  setQuoteAttempt((value) => value + 1);
                }}
              >
                Retry
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmitOrder}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Customer & Delivery Details */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-surface p-6 sm:p-8 rounded-3xl border border-line shadow-xs space-y-5">
                <div className="flex items-center gap-2 pb-3 border-b border-line">
                  <Truck className="w-5 h-5 text-brand-ink" />
                  <h2 className="text-base font-bold text-ink">1. Delivery Details</h2>
                </div>

                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                    Your Full Name <span className="text-brand-ink">*</span>
                  </label>
                  <input
                    id="checkout-name"
                    name="name"
                    autoComplete="name"
                    minLength={2}
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nusrat Jahan"
                    className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                    Mobile Number <span className="text-brand-ink">*</span>
                  </label>
                  <input
                    id="checkout-phone"
                    name="phone"
                    autoComplete="tel"
                    inputMode="tel"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01711223344 or +8801711223344"
                    className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface transition-all"
                  />
                  <span className="text-[11px] text-muted mt-1 block">
                    We will call or WhatsApp this number to confirm delivery.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-2">
                    Delivery Area <span className="text-brand-ink">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {zones.map((zone) => {
                      const isSelected = deliveryZone === zone.id;
                      return (
                        <label
                          key={zone.id}
                          className={`p-4 rounded-2xl border-2 cursor-pointer flex flex-col justify-between transition-all ${
                            isSelected ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:bg-subtle'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold text-ink">{zone.name}</span>
                            <input
                              type="radio"
                              name="deliveryZone"
                              checked={isSelected}
                              onChange={() => setDeliveryZone(zone.id)}
                              className="accent-brand"
                            />
                          </div>
                          <div className="flex justify-between items-baseline text-xs">
                            <span className="text-muted">{zone.estimatedDelivery}</span>
                            <span className="font-extrabold text-brand-ink">
                              {isFreeShipping && zone.id === 'inside_dhaka' ? 'FREE' : `৳${zone.fee}`}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="checkout-address" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                    Full Delivery Address <span className="text-brand-ink">*</span>
                  </label>
                  <textarea
                    id="checkout-address"
                    name="address"
                    autoComplete="street-address"
                    minLength={8}
                    rows={3}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House, Road, Area, Thana & District (e.g. House 14, Road 7, Banani, Dhaka)"
                    className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface transition-all resize-none"
                  />
                </div>

                <details className="border-t border-line pt-4">
                  <summary className="text-sm font-semibold text-brand-hover">
                    Add email or delivery note (optional)
                  </summary>
                  <div className="space-y-5 mt-4">
                    <div>
                      <label htmlFor="checkout-email" className="block text-xs font-bold text-ink uppercase tracking-wider mb-2">
                        Email Address <span className="text-muted font-normal lowercase">(optional)</span>
                      </label>
                      <input
                        id="checkout-email"
                        name="email"
                        autoComplete="email"
                        type="text"
                        inputMode="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                        Delivery Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Deliver after 3:00 PM / Call before coming"
                        className="w-full px-4 py-2.5 bg-subtle border border-line rounded-xl text-xs text-ink focus:outline-none focus:border-brand focus:bg-surface"
                      />
                    </div>
                  </div>
                </details>
              </div>

              <div className="bg-surface p-6 rounded-3xl border border-line shadow-xs space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-line">
                  <CreditCard className="w-5 h-5 text-brand-ink" />
                  <h2 className="text-base font-bold text-ink">2. Payment Method</h2>
                </div>
                <div className="p-4 rounded-2xl bg-subtle border border-line flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-brand text-on-primary flex items-center justify-center text-xs">
                      ✓
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-ink">Cash on Delivery (COD)</h4>
                      <p className="text-[11px] text-muted mt-0.5">
                        Pay cash to the rider when you receive your parcel.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-extrabold bg-brand/10 text-brand-ink px-2.5 py-1 rounded-full shrink-0">
                    Active
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
              <div className="bg-surface p-6 sm:p-8 rounded-3xl border border-line shadow-xs space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-line">
                  <div>
                    <h3 className="text-base font-bold text-ink">Order Summary</h3>
                    <button
                      type="button"
                      onClick={() => setIsCartOpen(true)}
                      className="text-xs text-brand-hover underline mt-1"
                    >
                      Edit your bag
                    </button>
                  </div>
                  <span className="text-xs text-muted font-semibold">
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {summaryItems.map((item, idx) => (
                    <div key={`${item.productId}-${item.variantSku}-${idx}`} className="flex gap-3 items-center text-xs">
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-subtle shrink-0 border border-line">
                        <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-ink truncate">{item.title}</p>
                        {item.variantName && <p className="text-[11px] text-muted">{item.variantName}</p>}
                        <p className="text-[11px] text-muted">Qty: {item.quantity}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-brand-ink">৳{item.itemTotal.toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Promo Code Box */}
                <div className="pt-3 border-t border-line space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-muted absolute left-3 top-3" />
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (promoInput.trim()) handleApplyPromo();
                          }
                        }}
                        placeholder="Promo code (optional)"
                        className="w-full pl-8 pr-3 py-2 bg-subtle border border-line rounded-xl text-xs font-mono uppercase text-ink focus:outline-none focus:border-brand"
                      />
                    </div>
                    {appliedPromo ? (
                      <button
                        type="button"
                        onClick={handleRemovePromo}
                        className="px-3 py-2 bg-subtle border border-line rounded-xl text-xs font-bold text-muted hover:text-ink flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        disabled={!promoInput.trim()}
                        className="px-4 py-2 bg-subtle border border-line hover:bg-page rounded-xl text-xs font-bold text-brand-ink disabled:opacity-50"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                  {quoteReady && quote.promoError && (
                    <p className="text-[11px] text-red-600 font-medium">{quote.promoError}</p>
                  )}
                  {quoteReady && quote.promoCode && discount > 0 && (
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      ✓ Promo &ldquo;{quote.promoCode}&rdquo; applied!
                    </p>
                  )}
                </div>

                {/* Breakdown */}
                <div className="space-y-2 pt-4 border-t border-line text-xs">
                  <div className="flex justify-between text-muted">
                    <span>Items Subtotal</span>
                    <span className="font-semibold text-ink">৳{verifiedSubtotal.toLocaleString()}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Discount {quote?.promoCode ? `(${quote.promoCode})` : ''}</span>
                      <span>−৳{discount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-muted">
                    <span>Delivery Charge ({selectedZoneObj.name})</span>
                    <span className="font-semibold text-ink">
                      {deliveryFee === 0 ? (
                        <span className="text-emerald-700 font-bold">FREE</span>
                      ) : (
                        `৳${deliveryFee}`
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-black text-ink pt-3 border-t border-line">
                    <span>Total Payable</span>
                    <span className="text-brand-ink text-lg">৳{grandTotal.toLocaleString()} BDT</span>
                  </div>
                </div>

                {quoteReady && verifiedSubtotal !== subtotal && (
                  <p role="status" className="text-sm text-brand-hover">
                    Prices have been updated. Please review the total before placing your order.
                  </p>
                )}

                <div className="fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:border-0 lg:p-0">
                  <button
                    type="submit"
                    disabled={isSubmitting || !quoteReady || !quote.canOrder || !!quoteError}
                    className="w-full py-4 px-6 bg-brand hover:bg-brand-hover disabled:opacity-60 text-on-primary font-extrabold text-sm sm:text-base rounded-2xl flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all"
                  >
                    {isSubmitting ? (
                      <span>Placing Order...</span>
                    ) : (
                      <>
                        <span>
                          {quoteReady
                            ? quote.canOrder
                              ? `Confirm Order · ৳${grandTotal.toLocaleString()}`
                              : 'Preview only · ordering unavailable'
                            : 'Checking price & stock…'}
                        </span>
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>

                  <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-muted">
                    <Lock className="w-3.5 h-3.5 text-brand-ink" />
                    <span>Safe & Easy • 100% Cash on Delivery</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
