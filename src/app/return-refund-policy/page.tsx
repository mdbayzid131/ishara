'use client';

import React from 'react';
import { useStore } from '@/context/StoreContext';

export default function ReturnRefundPolicyPage() {
  const { settings } = useStore();

  return (
    <div className="reference-policy bg-subtle py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-surface rounded-3xl border border-line p-6 sm:p-12 shadow-xs space-y-8">
          <div>
            <span className="text-xs font-bold text-brand-ink uppercase tracking-wider">Peace of Mind</span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-ink mt-1">Returns & Exchanges Policy</h1>
            <p className="text-xs sm:text-sm text-muted mt-1">7 Days Hassle-Free Exchange Guarantee</p>
          </div>

          <div className="space-y-6 text-xs sm:text-sm text-muted leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">1. Eligibility for 7-Day Exchange</h2>
              <p>
                We want you to feel completely confident when shopping with Ishara. If your item has a manufacturing defect, arrived in damaged condition, or you received the incorrect color/variant, you are entitled to an exchange within 7 days of parcel delivery.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">2. Conditions for Return / Replacement</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>The item must be unused, unwashed, and in its original pristine condition.</li>
                <li>All original brand tags, velvet pouches, or jewelry boxes must be intact.</li>
                <li>Provide a clear photo or short unboxing video showing the issue to our WhatsApp team.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">3. How to Initiate an Exchange</h2>
              <p>
                Simply message us on WhatsApp at <strong className="text-ink">{settings.phone}</strong> with your Order Number (e.g. ISH-2611-XXXX) and photo of the item. Our support agent will arrange a reverse courier pickup or doorstep swap.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
