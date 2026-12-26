'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { Category } from '@/types';
import { useHydrated } from '@/lib/use-hydrated';

const initialSettings = {
  storeName: 'Ishara',
  phone: process.env.NEXT_PUBLIC_STORE_PHONE || '+880 1893-032348',
  supportEmail: 'shoppingishara@gmail.com',
  metaPixelId: '',
  insideDhakaFee: 70,
  outsideDhakaFee: 130,
  freeShippingThreshold: 3000,
  announcementText: '',
  announcementTextBn: '',
};

const StoreContext = createContext({
  settings: initialSettings,
  categories: [] as Category[],
  settingsLoaded: false,
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settings, setSettings] = useState(initialSettings);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/settings', { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setSettings({ ...initialSettings, ...data.settings });
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setSettingsLoaded(true);
      });
    fetch('/api/categories', { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setCategories(data.categories);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <StoreContext.Provider value={{ settings, categories, settingsLoaded }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  const hydrated = useHydrated();
  return hydrated
    ? context
    : { settings: initialSettings, categories: [] as Category[], settingsLoaded: false };
}
