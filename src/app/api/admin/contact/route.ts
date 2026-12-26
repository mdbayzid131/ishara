import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db/connect';
import { ContactMessage } from '@/models/ContactMessage';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ success: true, messages: [], total: 0, page: 1, totalPages: 1 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || 'all';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '25', 10) || 25));

    const filter: Record<string, string> = {};
    if (status && status !== 'all' && ['new', 'read', 'resolved'].includes(status)) {
      filter.status = status;
    }

    const [messages, total] = await Promise.all([
      ContactMessage.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ContactMessage.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      messages: messages.map((m) => ({
        id: String(m._id),
        name: m.name,
        phone: m.phone || '',
        email: m.email || '',
        subject: m.subject,
        message: m.message,
        status: m.status,
        adminReply: m.adminReply || '',
        repliedAt: m.repliedAt || null,
        repliedBy: m.repliedBy || '',
        createdAt: m.createdAt,
      })),
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    console.error('Admin contact GET error:', error);
    return NextResponse.json({ error: 'Failed to load messages' }, { status: 500 });
  }
}
