import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { ContactMessage } from '@/models/ContactMessage';
import { checkRateLimit } from '@/lib/security/rateLimit';
import { notifyNewContactMessage } from '@/lib/notifications';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(100),
  phone: z.string().trim().max(30).optional().default(''),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  subject: z.string().trim().min(2, 'Please select a subject').max(120),
  message: z.string().trim().min(5, 'Message must be at least 5 characters').max(2000),
});

export async function POST(req: NextRequest) {
  try {
    const rateCheck = checkRateLimit(req, {
      windowMs: 60 * 1000,
      max: 5,
      keyPrefix: 'contact_submit',
    });
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Too many messages sent. Please wait a minute before trying again.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid message payload' },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { error: 'Direct messaging is temporarily unavailable. Please use WhatsApp or email.' },
        { status: 503 }
      );
    }

    await ContactMessage.create(parsed.data);
    await notifyNewContactMessage(parsed.data);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('Contact POST error:', error);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}
