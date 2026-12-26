import { cacheLife, cacheTag } from 'next/cache';
import { connectToDatabase } from '@/lib/db/connect';
import { StoreSetting } from '@/models/StoreSetting';

export interface PublicStoreSettings {
  storeName: string;
  phone: string;
  supportEmail: string;
  metaPixelId: string;
  insideDhakaFee: number;
  outsideDhakaFee: number;
  freeShippingThreshold: number;
  announcementText: string;
  announcementTextBn: string;
}

export const FALLBACK_STORE_SETTINGS: PublicStoreSettings = {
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

export async function getServerStoreSettings(): Promise<PublicStoreSettings> {
  'use cache';
  cacheTag('store-settings');
  cacheLife('minutes');

  try {
    const db = await connectToDatabase();
    if (!db) return FALLBACK_STORE_SETTINGS;

    const doc = await StoreSetting.findOne({ key: 'global_store_settings' }).lean();
    if (!doc) return FALLBACK_STORE_SETTINGS;

    return {
      storeName: doc.storeName || FALLBACK_STORE_SETTINGS.storeName,
      phone: doc.phone || FALLBACK_STORE_SETTINGS.phone,
      supportEmail: doc.supportEmail || FALLBACK_STORE_SETTINGS.supportEmail,
      metaPixelId: doc.metaPixelId || '',
      insideDhakaFee:
        typeof doc.insideDhakaFee === 'number'
          ? doc.insideDhakaFee
          : FALLBACK_STORE_SETTINGS.insideDhakaFee,
      outsideDhakaFee:
        typeof doc.outsideDhakaFee === 'number'
          ? doc.outsideDhakaFee
          : FALLBACK_STORE_SETTINGS.outsideDhakaFee,
      freeShippingThreshold:
        typeof doc.freeShippingThreshold === 'number'
          ? doc.freeShippingThreshold
          : FALLBACK_STORE_SETTINGS.freeShippingThreshold,
      announcementText: doc.announcementText || '',
      announcementTextBn: doc.announcementTextBn || '',
    };
  } catch {
    return FALLBACK_STORE_SETTINGS;
  }
}
