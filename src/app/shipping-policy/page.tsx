'use client';

import React from 'react';
import { Truck, MapPin } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export default function ShippingPolicyPage() {
  const { settings } = useStore();

  return (
    <div className="reference-policy bg-subtle py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-surface rounded-3xl border border-line p-6 sm:p-12 shadow-xs space-y-8">
          <div>
            <span className="text-xs font-bold text-brand-ink uppercase tracking-wider">
              Transparency & Care
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-ink mt-1">
              Shipping & Delivery Policy
            </h1>
            <p className="text-xs sm:text-sm text-muted mt-1">
              Bangladesh Operations • Updated 2026
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-brand-soft border border-brand-soft space-y-1">
              <span className="text-xs font-bold text-brand-ink uppercase flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Inside Dhaka City
              </span>
              <p className="text-xl font-black text-ink">৳{settings.insideDhakaFee} BDT</p>
              <p className="text-xs text-muted">Delivered within 24 - 48 Hours</p>
            </div>

            <div className="p-5 rounded-2xl bg-subtle border border-line space-y-1">
              <span className="text-xs font-bold text-brand-ink uppercase flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" /> Outside Dhaka (All BD)
              </span>
              <p className="text-xl font-black text-ink">৳{settings.outsideDhakaFee} BDT</p>
              <p className="text-xs text-muted">Delivered within 2 - 4 Business Days</p>
            </div>
          </div>

          <div className="space-y-6 text-xs sm:text-sm text-muted leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">1. 100% Cash on Delivery (COD)</h2>
              <p>
                We do not require any advance payment before dispatch. You pay the exact invoice amount in cash directly to the delivery rider when your parcel arrives.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">2. Check Parcel Before Paying</h2>
              <p>
                You are welcome to open the courier parcel and check the product before making payment. If you notice any damage or wrong item, you can return it immediately with the rider without paying.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">3. Order Confirmation Call / WhatsApp</h2>
              <p>
                To avoid accidental or duplicate orders, our support team will confirm your order by phone call or WhatsApp before handing your parcel to the courier.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">4. Free Shipping Offer</h2>
              <p>
                Orders of ৳{settings.freeShippingThreshold.toLocaleString()} or more automatically qualify for FREE delivery inside Dhaka!
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
