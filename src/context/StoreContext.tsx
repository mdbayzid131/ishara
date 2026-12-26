'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { Category } from '@/types';
import type { PublicStoreSettings } from '@/lib/store-settings';

const defaultSettings: PublicStoreSettings = {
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
  settings: defaultSettings,
  categories: [] as Category[],
  settingsLoaded: false,
});

export function StoreProvider({
  children,
  serverSettings,
}: {
  children: React.ReactNode;
  serverSettings?: Partial<PublicStoreSettings>;
}) {
  const mergedInitial: PublicStoreSettings = { ...defaultSettings, ...serverSettings };
  const [settingsLoaded, setSettingsLoaded] = useState(Boolean(serverSettings));
  const [settings, setSettings] = useState<PublicStoreSettings>(mergedInitial);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/settings', { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setSettings({ ...defaultSettings, ...data.settings });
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
  return useContext(StoreContext);
}
