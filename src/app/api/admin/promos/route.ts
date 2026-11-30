import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { PromoCode } from '@/models/PromoCode';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';

const createPromoSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Promo code must be at least 3 characters')
    .max(30)
    .transform((v) => v.toUpperCase().replace(/\s+/g, '')),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.number().positive(),
  minSpend: z.number().min(0).default(0),
  status: z.enum(['active', 'paused']).default('active'),
}).refine(
  (data) => data.discountType !== 'percentage' || data.discountValue <= 100,
  { message: 'Percentage discount cannot exceed 100%', path: ['discountValue'] }
);

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database not connected' }, { status: 503 });
    }

    const promos = await PromoCode.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json({
      success: true,
      promos: promos.map((p) => ({ ...p, id: String(p._id) })),
    });
  } catch (error) {
    console.error('Promos GET error:', error);
    return NextResponse.json({ error: 'Failed to load promo codes' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createPromoSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json({ error: issue?.message || 'Invalid promo code payload' }, { status: 400 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database not connected' }, { status: 503 });
    }

    const exists = await PromoCode.exists({ code: parsed.data.code });
    if (exists) {
      return NextResponse.json({ error: `Promo code "${parsed.data.code}" already exists.` }, { status: 409 });
    }

    const created = await PromoCode.create(parsed.data);
    return NextResponse.json(
      { success: true, promo: { ...created.toObject(), id: String(created._id) } },
      { status: 201 }
    );
  } catch (error) {
    console.error('Promos POST error:', error);
    return NextResponse.json({ error: 'Failed to create promo code' }, { status: 500 });
  }
}
