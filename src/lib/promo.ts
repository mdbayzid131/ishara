import type { ClientSession } from 'mongoose';
import { PromoCode } from '@/models/PromoCode';

export interface PromoResult {
  valid: boolean;
  code: string;
  discount: number;
  error?: string;
}

/**
 * Computes discount for a validated promo code against an order subtotal.
 * Caps percentage values at 100% and never exceeds the subtotal.
 */
export function calculatePromoDiscount(
  promo: { discountType: 'percentage' | 'fixed'; discountValue: number },
  subtotal: number
): number {
  if (subtotal <= 0) return 0;
  const raw =
    promo.discountType === 'percentage'
      ? Math.round((subtotal * Math.min(100, Math.max(0, promo.discountValue))) / 100)
      : Math.max(0, promo.discountValue);
  return Math.min(subtotal, raw);
}

/**
 * Looks up and validates an active promo code from MongoDB.
 */
export async function resolvePromoDiscount(
  rawCode: string | undefined,
  subtotal: number,
  session?: ClientSession
): Promise<PromoResult> {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) return { valid: true, code: '', discount: 0 };

  const query = PromoCode.findOne({ code });
  if (session) query.session(session);
  const promo = await query.lean();

  if (!promo) {
    return { valid: false, code, discount: 0, error: `Promo code "${code}" is invalid.` };
  }
  if (promo.status !== 'active') {
    return { valid: false, code, discount: 0, error: `Promo code "${code}" is currently inactive.` };
  }
  if (subtotal < (promo.minSpend || 0)) {
    return {
      valid: false,
      code,
      discount: 0,
      error: `Minimum spend of ৳${promo.minSpend.toLocaleString()} is required for "${code}".`,
    };
  }

  return {
    valid: true,
    code: promo.code,
    discount: calculatePromoDiscount(promo, subtotal),
  };
}
