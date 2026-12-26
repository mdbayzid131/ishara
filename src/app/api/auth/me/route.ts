import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { Customer } from '@/models/Customer';
import { CUSTOMER_COOKIE_NAME, verifyCustomerToken } from '@/lib/auth/customer';

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(CUSTOMER_COOKIE_NAME)?.value;
    const payload = token ? verifyCustomerToken(token) : null;
    if (!payload) {
      return NextResponse.json({ authenticated: false, customer: null });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ authenticated: false, customer: null });
    }

    const customer = await Customer.findById(payload.id).select('-passwordHash').lean();
    if (!customer) {
      return NextResponse.json({ authenticated: false, customer: null });
    }

    return NextResponse.json({
      authenticated: true,
      customer: {
        id: String(customer._id),
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        defaultAddress: customer.defaultAddress || '',
        defaultDeliveryZone: customer.defaultDeliveryZone || 'inside_dhaka',
      },
    });
  } catch (error) {
    console.error('Customer me GET error:', error);
    return NextResponse.json({ authenticated: false, customer: null });
  }
}

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  defaultAddress: z.string().trim().max(300).optional(),
  defaultDeliveryZone: z.enum(['inside_dhaka', 'outside_dhaka']).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const token = req.cookies.get(CUSTOMER_COOKIE_NAME)?.value;
    const payload = token ? verifyCustomerToken(token) : null;
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid profile details' }, { status: 400 });
    }

    const updates: Record<string, string> = {};
    if (parsed.data.name) updates.name = parsed.data.name;
    if (parsed.data.defaultAddress !== undefined) updates.defaultAddress = parsed.data.defaultAddress;
    if (parsed.data.defaultDeliveryZone) updates.defaultDeliveryZone = parsed.data.defaultDeliveryZone;

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
    }

    const updated = await Customer.findByIdAndUpdate(
      payload.id,
      { $set: updates },
      { returnDocument: 'after' }
    )
      .select('-passwordHash')
      .lean();

    if (!updated) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      customer: {
        id: String(updated._id),
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        defaultAddress: updated.defaultAddress || '',
        defaultDeliveryZone: updated.defaultDeliveryZone || 'inside_dhaka',
      },
    });
  } catch (error) {
    console.error('Customer profile PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update profile.' }, { status: 500 });
  }
}
