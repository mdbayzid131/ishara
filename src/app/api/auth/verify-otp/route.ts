import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { Customer } from '@/models/Customer';
import {
  CUSTOMER_COOKIE_NAME,
  CUSTOMER_COOKIE_OPTIONS,
  signCustomerToken,
} from '@/lib/auth/customer';
import { checkRateLimit } from '@/lib/security/rateLimit';

const verifySchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  otp: z.string().trim().regex(/^\d{6}$/, 'Please enter the 6-digit verification code'),
});

export async function POST(req: NextRequest) {
  try {
    const rate = checkRateLimit(req, { windowMs: 60_000, max: 10, keyPrefix: 'customer_verify_otp' });
    if (!rate.success) {
      return NextResponse.json(
        { error: 'Too many attempts. Please wait a minute.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid verification code' },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable right now.' }, { status: 503 });
    }

    const customer = await Customer.findOne({ email: parsed.data.email });
    if (!customer || !customer.otpHash || !customer.otpExpiresAt) {
      return NextResponse.json(
        { error: 'No pending verification code found. Please request a new code.' },
        { status: 400 }
      );
    }

    if (customer.otpExpiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: 'Verification code has expired. Please request a new code.' },
        { status: 400 }
      );
    }

    const inputHash = crypto.createHash('sha256').update(parsed.data.otp).digest('hex');
    const a = Buffer.from(inputHash);
    const b = Buffer.from(customer.otpHash);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return NextResponse.json(
        { error: 'Incorrect verification code. Please try again.' },
        { status: 400 }
      );
    }

    await Customer.updateOne(
      { _id: customer._id },
      { $set: { isEmailVerified: true }, $unset: { otpHash: 1, otpExpiresAt: 1 } }
    );

    const token = signCustomerToken({
      id: String(customer._id),
      email: customer.email,
      phone: customer.phone,
      name: customer.name,
    });

    const res = NextResponse.json({
      success: true,
      customer: {
        id: String(customer._id),
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        defaultAddress: customer.defaultAddress || '',
        defaultDeliveryZone: customer.defaultDeliveryZone || 'inside_dhaka',
      },
    });
    res.cookies.set(CUSTOMER_COOKIE_NAME, token, CUSTOMER_COOKIE_OPTIONS);
    return res;
  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json({ error: 'Failed to verify code.' }, { status: 500 });
  }
}
