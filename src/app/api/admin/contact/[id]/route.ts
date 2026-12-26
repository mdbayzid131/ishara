import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { ContactMessage } from '@/models/ContactMessage';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';
import { sendContactReplyEmail } from '@/lib/notifications';

const updateContactSchema = z.object({
  status: z.enum(['new', 'read', 'resolved']),
});

const replyContactSchema = z.object({
  replyText: z.string().trim().min(2, 'Reply must be at least 2 characters').max(3000),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid message ID' }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database not connected' }, { status: 503 });
    }

    const updated = await ContactMessage.findByIdAndUpdate(
      id,
      { status: parsed.data.status },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, status: updated.status });
  } catch (error) {
    console.error('Admin contact PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update message' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const admin = token ? verifyAdminToken(token) : null;
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid message ID' }, { status: 400 });
    }

    const body = await req.json();
    const parsed = replyContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid reply' },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database not connected' }, { status: 503 });
    }

    const msg = await ContactMessage.findById(id);
    if (!msg) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    if (!msg.email) {
      return NextResponse.json(
        { error: 'Customer did not provide an email address. Use phone or WhatsApp instead.' },
        { status: 400 }
      );
    }

    const emailRes = await sendContactReplyEmail({
      to: msg.email,
      customerName: msg.name,
      subject: msg.subject,
      replyText: parsed.data.replyText,
      originalMessage: msg.message,
    });

    if (!emailRes.sent) {
      return NextResponse.json(
        { error: emailRes.error || 'Could not send email reply.' },
        { status: 502 }
      );
    }

    const updated = await ContactMessage.findByIdAndUpdate(
      id,
      {
        $set: {
          adminReply: parsed.data.replyText,
          repliedAt: new Date(),
          repliedBy: admin.name || admin.email,
          status: 'resolved',
        },
      },
      { returnDocument: 'after' }
    ).lean();

    return NextResponse.json({
      success: true,
      status: updated?.status || 'resolved',
      adminReply: parsed.data.replyText,
    });
  } catch (error) {
    console.error('Admin contact POST reply error:', error);
    const message = error instanceof Error ? error.message : 'Failed to send reply';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid message ID' }, { status: 400 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database not connected' }, { status: 503 });
    }

    const deleted = await ContactMessage.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin contact DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete message' }, { status: 500 });
  }
}
