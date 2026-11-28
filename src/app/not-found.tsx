import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-page px-4 py-16">
      <div className="max-w-md w-full bg-surface p-8 sm:p-10 rounded-3xl border border-line text-center space-y-6 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-brand-soft text-brand-ink mx-auto flex items-center justify-center font-black text-2xl">
          404
        </div>
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-ink">
            Page Not Found
          </h2>
          <p className="text-xs sm:text-sm text-muted">
            The product or page you are looking for might have been moved or is no longer available.
          </p>
        </div>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="px-6 py-3 bg-brand text-on-primary text-xs font-bold rounded-full hover:bg-brand-hover transition-colors shadow-xs"
          >
            Back to Homepage
          </Link>
          <Link
            href="/shop"
            className="px-6 py-3 bg-page text-ink border border-line text-xs font-bold rounded-full hover:bg-surface transition-colors"
          >
            Browse Products
          </Link>
        </div>
      </div>
    </div>
  );
}
