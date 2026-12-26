import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { StoreSetting } from '@/models/StoreSetting';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';

const updateSettingsSchema = z.object({
  storeName: z.string().min(2).default('Ishara Lifestyle'),
  phone: z.string().min(5).default('+880 1893-032348'),
  supportEmail: z.string().email().default('shoppingishara@gmail.com'),
  insideDhakaFee: z.number().min(0).default(70),
  outsideDhakaFee: z.number().min(0).default(130),
  freeShippingThreshold: z.number().min(0).default(3000),
  metaPixelId: z.string().regex(/^(?:\d{5,25})?$/, 'Use a numeric Meta Pixel ID or leave it empty.').optional().default(''),
  announcementText: z.string().max(240).optional(),
  announcementTextBn: z.string().max(240).optional(),
});

const patchSettingsSchema = z.object({
  storeName: z.string().min(2).optional(),
  phone: z.string().min(5).optional(),
  supportEmail: z.string().email().optional(),
  insideDhakaFee: z.number().min(0).optional(),
  outsideDhakaFee: z.number().min(0).optional(),
  freeShippingThreshold: z.number().min(0).optional(),
  metaPixelId: z.string().regex(/^(?:\d{5,25})?$/, 'Use a numeric Meta Pixel ID or leave it empty.').optional(),
  announcementText: z.string().max(240).optional(),
  announcementTextBn: z.string().max(240).optional(),
});

const DEFAULT_SETTINGS = {
  storeName: 'Ishara Lifestyle',
  phone: '+880 1893-032348',
  supportEmail: 'shoppingishara@gmail.com',
  insideDhakaFee: 70,
  outsideDhakaFee: 130,
  freeShippingThreshold: 3000,
  metaPixelId: '',
  announcementText: '',
  announcementTextBn: '',
};

export async function GET() {
  try {
    const db = await connectToDatabase();
    if (db) {
      const setting = await StoreSetting.findOne({ key: 'global_store_settings' }).lean();
      if (setting) {
        return NextResponse.json({ success: true, settings: setting });
      }
    }
    return NextResponse.json({ success: true, settings: DEFAULT_SETTINGS });
  } catch (error) {
    console.error('Settings GET error:', error);
    return NextResponse.json({ success: true, settings: DEFAULT_SETTINGS });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized backoffice access' }, { status: 401 });
    }

    const body = await req.json();
    const result = updateSettingsSchema.safeParse(body);

    if (!result.success) {
      const issue = result.error.issues[0];
      return NextResponse.json({ error: issue?.message || 'Invalid store settings' }, { status: 400 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { error: 'Database not connected. Please verify MongoDB connection.' },
        { status: 503 }
      );
    }

    const updated = await StoreSetting.findOneAndUpdate(
      { key: 'global_store_settings' },
      { $set: result.data },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    revalidateTag('store-settings', 'max');

    return NextResponse.json({ success: true, settings: updated });
  } catch (error) {
    console.error('Settings PUT error:', error);
    return NextResponse.json({ error: 'Failed to save store settings' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized backoffice access' }, { status: 401 });
    }

    const body = await req.json();
    const result = patchSettingsSchema.safeParse(body);

    if (!result.success) {
      const issue = result.error.issues[0];
      return NextResponse.json({ error: issue?.message || 'Invalid store settings' }, { status: 400 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { error: 'Database not connected. Please verify MongoDB connection.' },
        { status: 503 }
      );
    }

    const updated = await StoreSetting.findOneAndUpdate(
      { key: 'global_store_settings' },
      { $set: result.data },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    revalidateTag('store-settings', 'max');

    return NextResponse.json({ success: true, settings: updated });
  } catch (error) {
    console.error('Settings PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update store settings' }, { status: 500 });
  }
}
