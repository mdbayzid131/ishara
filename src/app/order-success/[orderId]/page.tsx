'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from '@/components/product/ProductImage';
import { CheckCircle, Truck, Phone, MapPin, Copy, Check } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

interface StoredOrder {
  orderNumber: string;
  customer: {
    name: string;
    phone: string;
    address: string;
    deliveryZone: string;
    notes?: string;
  };
  items: {
    title: string;
    variantName?: string;
    price: number;
    quantity: number;
    image: string;
  }[];
  subtotal: number;
  deliveryFee: number;
  discount?: number;
  grandTotal: number;
  paymentMethod: string;
  createdAt: string;
}

function OrderSuccessContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = params?.orderId as string;
  const { settings } = useStore();
  const [order, setOrder] = useState<StoredOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!orderId) return;

    let isMounted = true;
    let token = searchParams.get('token');
    try {
      token ||= sessionStorage.getItem(`order_token_${orderId}`);
    } catch {
      // Use URL token if storage is unavailable
    }

    const fetchOrder = async () => {
      try {
        if (token) {
          const res = await fetch(`/api/orders/${orderId}?token=${encodeURIComponent(token)}`);
          if (res.ok) {
            const data = await res.json();
            if (data.success && data.order && isMounted) {
              setOrder({
                orderNumber: data.order.orderNumber,
                customer: data.order.customer,
                items: data.order.items || [],
                subtotal: data.order.subtotal,
                deliveryFee: data.order.deliveryFee,
                discount: data.order.discount || 0,
                grandTotal: data.order.totalAmount,
                paymentMethod: data.order.paymentMethod || 'Cash on Delivery (COD)',
                createdAt: data.order.createdAt,
              });
              return;
            }
          }
        }

        const stored = sessionStorage.getItem(`order_${orderId}`);
        if (stored && token && isMounted && token === sessionStorage.getItem(`order_token_${orderId}`)) {
          const parsed = JSON.parse(stored);
          setOrder({
            ...parsed,
            grandTotal: parsed.grandTotal || parsed.totalAmount || 0,
          });
          return;
        }
      } catch (e) {
        console.error('Failed to load order confirmation:', e);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchOrder();
    return () => {
      isMounted = false;
    };
  }, [orderId, searchParams]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted webviews.
    }
  };

  if (isLoading) return <div role="status" className="p-16 text-center">Verifying your order…</div>;

  if (!order) {
    return (
      <div className="p-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">We couldn’t verify this order</h1>
        <p className="text-sm text-muted">
          Open the confirmation link from your order or track it using your order number and mobile number.
        </p>
        <Link className="underline text-brand-hover" href="/track-order">
          Track your order
        </Link>
      </div>
    );
  }

  const trackHref = `/track-order?order=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(order.customer.phone)}`;

  return (
    <div className="bg-subtle py-12 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-surface rounded-3xl border border-line shadow-md p-6 sm:p-10 text-center space-y-8">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full mx-auto flex items-center justify-center shadow-xs">
            <CheckCircle className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-brand-ink uppercase tracking-widest">
              Order Confirmed
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-ink">Thank You for Your Order!</h1>
            <p className="text-xs sm:text-sm text-muted max-w-md mx-auto">
              Your order has been received and is now being prepared for dispatch. Our team will call or WhatsApp you shortly.
            </p>
          </div>

          <div className="inline-block p-4 rounded-2xl bg-brand-soft border border-brand-soft text-center">
            <p className="text-[11px] text-muted uppercase tracking-wider font-semibold">
              Order Reference Number
            </p>
            <div className="flex items-center justify-center gap-2 mt-0.5">
              <p className="text-xl sm:text-2xl font-black text-brand-ink tracking-wider">{orderId}</p>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1.5 rounded-lg bg-surface/80 text-brand-ink hover:bg-surface cursor-pointer"
                aria-label="Copy order number"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-muted mt-1">
              {copied ? 'Order number copied!' : 'Save this reference code to track your parcel status.'}
            </p>
          </div>

          <div className="text-left border-t border-line pt-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-subtle space-y-1">
                <span className="font-bold text-ink flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-brand-ink" /> Recipient & Address
                </span>
                <p className="font-semibold text-ink">{order.customer.name}</p>
                <p className="text-muted">{order.customer.phone}</p>
                <p className="text-muted">{order.customer.address}</p>
              </div>

              <div className="p-4 rounded-2xl bg-subtle space-y-1">
                <span className="font-bold text-ink flex items-center gap-1.5 mb-1">
                  <Truck className="w-3.5 h-3.5 text-brand-ink" /> Shipping Method
                </span>
                <p className="font-semibold text-ink">{order.customer.deliveryZone}</p>
                <p className="text-muted">Payment: Cash on Delivery (COD)</p>
                <p className="text-emerald-700 font-semibold">Pay upon receiving package</p>
              </div>
            </div>

            {order.items.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-ink uppercase tracking-wider">Ordered Items</h4>
                <div className="space-y-2 border border-line rounded-2xl p-4 bg-subtle/40">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs py-1">
                      <div className="flex items-center gap-2.5">
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-surface shrink-0 border border-line">
                          <Image
                            src={item.image || '/images/ishara-logo.png'}
                            alt={item.title || 'Product'}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-semibold text-ink">{item.title}</p>
                          {item.variantName && <p className="text-[11px] text-muted">Option: {item.variantName}</p>}
                          <p className="text-[11px] text-muted">Qty: {item.quantity}</p>
                        </div>
                      </div>
                      <span className="font-bold text-brand-ink">৳{(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}

                  <div className="pt-3 border-t border-line space-y-1.5 text-xs">
                    <div className="flex justify-between text-muted">
                      <span>Delivery Fee:</span>
                      <span>{order.deliveryFee === 0 ? 'FREE' : `৳${order.deliveryFee.toLocaleString()}`}</span>
                    </div>
                    {(order.discount || 0) > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Discount:</span>
                        <span>−৳{(order.discount || 0).toLocaleString()}</span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-line flex justify-between text-sm font-extrabold text-ink">
                      <span>Total Amount Payable (COD):</span>
                      <span className="text-brand-ink">৳{order.grandTotal.toLocaleString()} BDT</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link
              href={trackHref}
              className="w-full sm:w-auto px-6 py-3.5 bg-brand text-on-primary text-xs sm:text-sm font-bold rounded-full hover:bg-brand-hover transition-colors shadow-sm"
            >
              Track Order Status
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto px-6 py-3.5 bg-surface text-ink border border-line text-xs sm:text-sm font-bold rounded-full hover:bg-subtle transition-colors"
            >
              Continue Shopping
            </Link>
          </div>

          <div className="pt-4 border-t border-line text-xs text-muted flex items-center justify-center gap-2">
            <Phone className="w-4 h-4 text-brand-ink" />
            <span>
              Have a query? WhatsApp us at <strong className="text-ink">{settings.phone}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading order details...</div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
