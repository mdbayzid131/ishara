import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Noto_Sans_Bengali } from 'next/font/google';
import './globals.css';
import './studio.css';
import './reference.css';
import './palette.css';
import './interactions.css';
import { WishlistProvider } from '@/context/WishlistContext';
import { StoreProvider } from '@/context/StoreContext';
import { FALLBACK_STORE_SETTINGS, getServerStoreSettings } from '@/lib/store-settings';
import { CartProvider } from '@/context/CartContext';
import { CustomerProvider } from '@/context/CustomerContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/cart/CartDrawer';
import AnalyticsTracker from '@/components/tracking/AnalyticsTracker';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bn',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.isharashop.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Ishara — An Expression of You | Fashion & Beauty',
  description: 'Discover Ishara fashion, beauty and accessories in Bangladesh. 100% Cash on Delivery, 24-48h Dhaka delivery, and 7 days easy exchange.',
  keywords: ['Ishara', 'Ladies accessories Bangladesh', 'handbags Dhaka', 'jewelry online BD', 'Cash on Delivery', 'ladies fashion BD'],
  openGraph: {
    title: 'Ishara — Luxury Ladies Accessories & Lifestyle',
    description: 'Elegance in Every Detail. Handcrafted jewelry, structured luxury handbags, and lifestyle gadgets with Cash on Delivery in Bangladesh.',
    url: siteUrl,
    siteName: 'Ishara Bangladesh',
    images: [
      {
        url: '/images/ishara-og.png',
        width: 1200,
        height: 630,
        alt: 'Ishara — An Expression of You',
      },
    ],
    locale: 'en_BD',
    type: 'website',
  },
};

function AppProviders({
  serverSettings,
  children,
}: {
  serverSettings: typeof FALLBACK_STORE_SETTINGS;
  children: React.ReactNode;
}) {
  return (
    <StoreProvider serverSettings={serverSettings}>
      <CustomerProvider>
        <AnalyticsTracker />
        <WishlistProvider>
          <CartProvider>
            <Suspense fallback={null}>
              <Navbar />
            </Suspense>
            <Suspense fallback={null}>
              <CartDrawer />
            </Suspense>
            <main id="main-content" className="flex-1 storefront-content">
              {process.env.NODE_ENV !== 'production' && process.env.ISHARA_DEMO_MODE === '1' && (
                <div role="status" className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs text-amber-900">
                  Preview mode · Sample products. Orders are disabled until the database is connected.
                </div>
              )}
              {children}
            </main>
            <Suspense fallback={null}>
              <Footer />
            </Suspense>
          </CartProvider>
        </WishlistProvider>
      </CustomerProvider>
    </StoreProvider>
  );
}

async function LiveStoreProviders({ children }: { children: React.ReactNode }) {
  const serverSettings = await getServerStoreSettings();
  return <AppProviders serverSettings={serverSettings}>{children}</AppProviders>;
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${jakarta.variable} ${notoBengali.variable}`} data-scroll-behavior="smooth">
      <body className="min-h-screen flex flex-col bg-page text-ink antialiased" suppressHydrationWarning>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-surface focus:p-3 focus:rounded-lg">Skip to content</a>
        <Suspense fallback={<AppProviders serverSettings={FALLBACK_STORE_SETTINGS}>{children}</AppProviders>}>
          <LiveStoreProviders>{children}</LiveStoreProviders>
        </Suspense>
      </body>
    </html>
  );
}
