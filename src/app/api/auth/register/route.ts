import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { Customer } from '@/models/Customer';
import { hashPassword } from '@/lib/auth';
import { sendOtpEmail } from '@/lib/notifications';
import { normalizePhone } from '@/lib/phone';
import { checkRateLimit } from '@/lib/security/rateLimit';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  phone: z.string().trim().min(10, 'Please enter a valid BD phone number'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  defaultAddress: z.string().trim().max(300).optional().default(''),
  defaultDeliveryZone: z.enum(['inside_dhaka', 'outside_dhaka']).optional().default('inside_dhaka'),
});

export async function POST(req: NextRequest) {
  try {
    const rate = checkRateLimit(req, { windowMs: 60_000, max: 10, keyPrefix: 'customer_register' });
    if (!rate.success) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a minute.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration details' },
        { status: 400 }
      );
    }

    const cleanPhone = normalizePhone(parsed.data.phone);
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      return NextResponse.json(
        { error: 'Please enter a valid 11-digit Bangladeshi mobile number (e.g. 01711223344).' },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable right now.' }, { status: 503 });
    }

    const existingEmail = await Customer.findOne({ email: parsed.data.email });
    if (existingEmail) {
      if (existingEmail.isEmailVerified === false) {
        const otp = String(crypto.randomInt(100000, 999999));
        const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
        const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        const passwordHash = await hashPassword(parsed.data.password);

        await Customer.updateOne(
          { _id: existingEmail._id },
          {
            $set: {
              name: parsed.data.name,
              passwordHash,
              defaultAddress: parsed.data.defaultAddress,
              defaultDeliveryZone: parsed.data.defaultDeliveryZone,
              otpHash,
              otpExpiresAt,
            },
          }
        );

        await sendOtpEmail({ to: existingEmail.email, name: parsed.data.name, otp });
        return NextResponse.json({
          success: true,
          requiresVerification: true,
          email: existingEmail.email,
        });
      }
      return NextResponse.json(
        { error: 'An account with this email already exists. Please log in.' },
        { status: 409 }
      );
    }

    const existingPhone = await Customer.findOne({ phone: cleanPhone }).lean();
    if (existingPhone) {
      return NextResponse.json(
        { error: 'An account with this phone number already exists. Please log in.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await Customer.create({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: cleanPhone,
      passwordHash,
      defaultAddress: parsed.data.defaultAddress,
      defaultDeliveryZone: parsed.data.defaultDeliveryZone,
      isEmailVerified: false,
      otpHash,
      otpExpiresAt,
    });

    const emailRes = await sendOtpEmail({
      to: parsed.data.email,
      name: parsed.data.name,
      otp,
    });

    if (!emailRes.sent) {
      return NextResponse.json(
        {
          error:
            emailRes.error ||
            'Account created, but could not send verification email. Please try resending the code.',
          requiresVerification: true,
          email: parsed.data.email,
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        requiresVerification: true,
        email: parsed.data.email,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Customer register error:', error);
    return NextResponse.json({ error: 'Failed to create account.' }, { status: 500 });
  }
}
