'use client';

import Link from 'next/link';

export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-5">
      <h1 className="text-2xl font-bold">We couldn’t load the store</h1>
      <p className="text-muted">Please try again in a moment. Your shopping bag is kept on this device.</p>
      <button onClick={() => reset()} className="rounded-xl bg-brand px-6 py-3 text-on-primary">
        Try again
      </button>
      <Link href="/contact" className="block underline text-brand-ink">
        Contact us
      </Link>
    </div>
  );
}
