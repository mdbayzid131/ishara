'use client';
import { useEffect, useRef, Suspense } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { captureUtmParams } from '@/lib/tracking/utm';
import { META_PIXEL_ID, initializePixel, trackingAllowed, trackPixelEvent } from '@/lib/tracking/pixel';

function Tracker() {
  const pathname = usePathname();
  const { settings, settingsLoaded } = useStore();
  const id = settings.metaPixelId || META_PIXEL_ID;
  const allowed = trackingAllowed(pathname);
  const lastPage = useRef('');
  useEffect(() => {
    if (!allowed) return;
    captureUtmParams();
    if (!settingsLoaded || !initializePixel(id)) return;
    const key = id + ':' + pathname;
    if (lastPage.current !== key) { trackPixelEvent('PageView'); lastPage.current = key; }
  }, [pathname, id, allowed, settingsLoaded]);
  return allowed && settingsLoaded && /^\d{5,25}$/.test(id) ? <Script id="meta-pixel-library" src="https://connect.facebook.net/en_US/fbevents.js" strategy="afterInteractive" /> : null;
}
export default function AnalyticsTracker() { return <Suspense fallback={null}><Tracker /></Suspense>; }
