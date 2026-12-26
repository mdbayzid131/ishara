import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { Customer } from '@/models/Customer';
import { sendOtpEmail } from '@/lib/notifications';
import { checkRateLimit } from '@/lib/security/rateLimit';

const resendSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
});

export async function POST(req: NextRequest) {
  try {
    const rate = checkRateLimit(req, { windowMs: 60_000, max: 3, keyPrefix: 'customer_resend_otp' });
    if (!rate.success) {
      return NextResponse.json(
        { error: 'Please wait a minute before requesting another code.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = resendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable right now.' }, { status: 503 });
    }

    const customer = await Customer.findOne({ email: parsed.data.email });
    if (!customer) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }

    if (customer.isEmailVerified) {
      return NextResponse.json({ error: 'This email is already verified. Please log in.' }, { status: 400 });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await Customer.updateOne({ _id: customer._id }, { $set: { otpHash, otpExpiresAt } });

    const emailRes = await sendOtpEmail({ to: customer.email, name: customer.name, otp });
    if (!emailRes.sent) {
      return NextResponse.json(
        { error: emailRes.error || 'Could not send verification email.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Resend OTP error:', error);
    return NextResponse.json({ error: 'Failed to resend verification code.' }, { status: 500 });
  }
}
