import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { Customer } from '@/models/Customer';
import { verifyPassword } from '@/lib/auth';
import {
  CUSTOMER_COOKIE_NAME,
  CUSTOMER_COOKIE_OPTIONS,
  signCustomerToken,
} from '@/lib/auth/customer';
import { normalizePhone } from '@/lib/phone';
import { checkRateLimit } from '@/lib/security/rateLimit';

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Please enter your email or phone number'),
  password: z.string().min(1, 'Please enter your password'),
});

export async function POST(req: NextRequest) {
  try {
    const rate = checkRateLimit(req, { windowMs: 60_000, max: 10, keyPrefix: 'customer_login' });
    if (!rate.success) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait a minute.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid credentials' },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable right now.' }, { status: 503 });
    }

    const raw = parsed.data.identifier;
    const query = raw.includes('@')
      ? { email: raw.toLowerCase() }
      : { phone: normalizePhone(raw) };

    const customer = await Customer.findOne(query);
    if (!customer) {
      return NextResponse.json({ error: 'Invalid email/phone or password.' }, { status: 401 });
    }

    const valid = await verifyPassword(parsed.data.password, customer.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email/phone or password.' }, { status: 401 });
    }

    if (customer.isEmailVerified === false) {
      return NextResponse.json(
        {
          success: false,
          requiresVerification: true,
          email: customer.email,
          error: 'Please verify your email address with the 6-digit code first.',
        },
        { status: 403 }
      );
    }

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
    console.error('Customer login error:', error);
    return NextResponse.json({ error: 'Failed to log in.' }, { status: 500 });
  }
}
