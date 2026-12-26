import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db/connect';
import { Order } from '@/models/Order';
import { Customer } from '@/models/Customer';
import { CUSTOMER_COOKIE_NAME, verifyCustomerToken } from '@/lib/auth/customer';

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(CUSTOMER_COOKIE_NAME)?.value;
    const payload = token ? verifyCustomerToken(token) : null;
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json({ success: true, orders: [] });
    }

    const customer = await Customer.findById(payload.id).lean();
    if (!customer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only return orders placed while signed in to this account to prevent
    // unauthorized access to guest orders via unverified phone/email changes.
    const orders = await Order.find({
      customerId: customer._id,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json({
      success: true,
      orders: orders.map((o) => ({
        orderNumber: o.orderNumber,
        status: o.status,
        totalAmount: o.totalAmount,
        subtotal: o.subtotal,
        deliveryFee: o.deliveryFee,
        discount: o.discount || 0,
        items: o.items,
        courier: {
          provider: o.courier?.provider || '',
          trackingCode: o.courier?.trackingCode || '',
        },
        createdAt: o.createdAt,
      })),
    });
  } catch (error) {
    console.error('Customer orders GET error:', error);
    return NextResponse.json({ error: 'Failed to load orders.' }, { status: 500 });
  }
}
