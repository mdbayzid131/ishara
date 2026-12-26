'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PageIntro from '@/components/layout/PageIntro';
import { normalizePhone } from '@/lib/phone';
import type { OrderStatus } from '@/types';
import { Search, AlertCircle, Phone } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

interface TrackingResult {
  orderNumber: string;
  status: OrderStatus;
  customerName: string;
  deliveryZone: string;
  totalAmount: number;
  courierName?: string;
  trackingCode?: string;
  createdAt: string;
  estimatedDelivery: string;
  timeline?: { status: OrderStatus; timestamp: string }[];
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const { settings } = useStore();

  const initialOrder = searchParams.get('order') || '';
  const initialPhone = searchParams.get('phone') || '';

  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState<TrackingResult | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [phoneError, setPhoneError] = useState('');

  const performLookup = async (rawOrder: string, rawPhone: string) => {
    setNotFound(false);
    setResult(null);
    setPhoneError('');

    const cleanOrder = rawOrder.trim().toUpperCase();
    const cleanPhone = normalizePhone(rawPhone);

    if (!cleanOrder || !cleanPhone) return;
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      setPhoneError('Please enter a valid 11-digit BD mobile number (e.g. 017XXXXXXXX).');
      return;
    }

    setIsSearching(true);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber: cleanOrder, phone: cleanPhone }),
      });

      const data = await res.json();

      if (res.ok && data.success && data.order) {
        setResult({
          orderNumber: data.order.orderNumber,
          status: data.order.status,
          customerName: data.order.customerName,
          deliveryZone: data.order.deliveryZone,
          totalAmount: data.order.totalAmount,
          courierName: data.order.courierName,
          trackingCode: data.order.trackingCode,
          timeline: data.order.timeline || [],
          createdAt: new Date(data.order.createdAt).toLocaleDateString('en-GB'),
          estimatedDelivery:
            data.order.status === 'delivered'
              ? 'Delivered'
              : data.order.status === 'cancelled'
              ? 'Order cancelled'
              : data.order.status === 'returned'
              ? 'Order returned'
              : 'Our team will confirm the delivery schedule',
        });
        return;
      }

      setNotFound(true);
    } catch (err) {
      console.error('Tracking fetch error:', err);
      setNotFound(true);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (!initialOrder || !initialPhone) return;
    const timer = window.setTimeout(() => {
      void performLookup(initialOrder, initialPhone);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLookup(orderNumber, phoneNumber);
  };

  const steps = [
    { title: 'Order Placed', desc: 'Received in system', key: 'pending' },
    { title: 'Confirmed', desc: 'Verified by Ishara team', key: 'confirmed' },
    { title: 'Packed & Processing', desc: 'Inspected and packaged', key: 'processing' },
    { title: 'With Courier', desc: 'Dispatched for doorstep delivery', key: 'shipped' },
    { title: 'Delivered', desc: 'Completed at destination', key: 'delivered' },
  ];

  const getStepStatus = (stepKey: string, currentStatus: string) => {
    const order = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
    const currentIndex = order.indexOf(currentStatus);
    const stepIndex = order.indexOf(stepKey);
    if (currentIndex === -1) return 'upcoming';
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return 'upcoming';
  };

  const waDigits = settings.phone.replace(/\D/g, '').replace(/^0/, '880');

  return (
    <div className="reference-page tracking-reference">
      <PageIntro
        page="Track order"
        eyebrow="YOUR ORDER, AT A GLANCE"
        title="From our door"
        accent="to yours."
        description="Enter your order number and mobile number below to check the latest status of your Ishara order."
        image="/images/editorial/beauty-campaign.webp"
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-surface rounded-3xl border border-line p-6 sm:p-8 shadow-xs mb-8">
          <form onSubmit={handleTrack} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                  Order Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ISH-2611-XXXXXX"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm uppercase text-ink focus:outline-none focus:border-brand focus:bg-surface"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="017XXXXXXXX"
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    if (phoneError) setPhoneError('');
                  }}
                  className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface"
                />
                {phoneError && <p className="text-xs text-red-600 mt-1">{phoneError}</p>}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="w-full py-3.5 px-6 bg-brand hover:bg-brand-hover text-on-primary font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.99]"
            >
              <Search className="w-4 h-4" />
              <span>{isSearching ? 'Checking Status...' : 'Track My Order'}</span>
            </button>
          </form>
        </div>

        {notFound && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
            <h3 className="text-sm font-bold text-amber-900">Order Not Found</h3>
            <p className="text-xs text-amber-700 max-w-md mx-auto">
              We couldn&apos;t find an order matching that reference number and phone number. Please check the spelling or reach out on WhatsApp.
            </p>
          </div>
        )}

        {result && (
          <div className="bg-surface rounded-3xl border border-line p-6 sm:p-8 shadow-md space-y-8 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-6 border-b border-line gap-4">
              <div>
                <span className="text-[11px] text-muted uppercase tracking-wider font-semibold">
                  Order Reference
                </span>
                <h3 className="text-xl font-black text-brand-ink">{result.orderNumber}</h3>
                <p className="text-xs text-muted mt-0.5">Placed on {result.createdAt}</p>
              </div>

              <div className="sm:text-right">
                <span className="text-[11px] text-muted uppercase tracking-wider font-semibold">
                  Total Payable (COD)
                </span>
                <p className="text-lg font-bold text-ink">৳{result.totalAmount.toLocaleString()} BDT</p>
                <span className="inline-block px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[11px] font-semibold rounded-full mt-1">
                  Cash on Delivery
                </span>
              </div>
            </div>

            {result.trackingCode ? (
              <div className="p-4 rounded-2xl bg-brand-soft border border-brand-soft flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                <div>
                  <p className="font-bold text-ink">Courier Partner: {result.courierName}</p>
                  <p className="text-muted">Tracking Code: {result.trackingCode}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-muted">Estimated Delivery</p>
                  <p className="font-extrabold text-brand-ink">{result.estimatedDelivery}</p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-subtle border border-line flex items-center justify-between text-xs">
                <span className="text-muted">Fulfillment Partner:</span>
                <span className="font-bold text-brand-ink">Preparing package for courier handover</span>
              </div>
            )}

            <div className="space-y-6">
              <h4 className="text-xs font-bold text-ink uppercase tracking-wider">Progress Timeline</h4>

              {(result.status === 'cancelled' || result.status === 'returned') && (
                <p role="status" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                  This order has been {result.status}.
                </p>
              )}

              <div>
                {steps.map((step, idx) => {
                  const state = getStepStatus(step.key, result.status);
                  const event = result.timeline?.find((e) => e.status === step.key);
                  const isLast = idx === steps.length - 1;
                  return (
                    <div key={step.key} className="flex gap-4">
                      <div className="flex flex-col items-center shrink-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                            state === 'completed'
                              ? 'bg-brand text-on-primary shadow-xs'
                              : state === 'current'
                              ? 'bg-brand text-on-primary ring-4 ring-brand/20 shadow-xs'
                              : 'bg-subtle text-muted border-2 border-line'
                          }`}
                        >
                          {state === 'completed' ? '✓' : idx + 1}
                        </div>
                        {!isLast && (
                          <div
                            className={`w-0.5 flex-1 min-h-7 my-1.5 rounded-full transition-colors ${
                              state === 'completed' ? 'bg-brand' : 'bg-line'
                            }`}
                          />
                        )}
                      </div>

                      <div className={isLast ? 'pt-1 pb-1' : 'pt-1 pb-6'}>
                        <div className="flex flex-wrap items-center gap-2">
                          <h5 className={`text-xs sm:text-sm font-bold ${state === 'upcoming' ? 'text-muted' : 'text-ink'}`}>
                            {step.title}
                          </h5>
                          {state === 'current' && (
                            <span className="px-2 py-0.5 rounded-full bg-brand-soft text-brand-ink text-[10px] font-bold uppercase tracking-wider">
                              Current
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted mt-0.5">{step.desc}</p>
                        {event && (
                          <p className="text-[11px] font-medium text-brand-ink mt-1">
                            {new Date(event.timestamp).toLocaleString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-6 border-t border-line flex items-center justify-between text-xs text-muted">
              <span>Need assistance with this parcel?</span>
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-brand-ink hover:underline flex items-center gap-1"
              >
                <Phone className="w-3.5 h-3.5" /> WhatsApp Support
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-muted">Loading...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
