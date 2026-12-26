import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { Order, OrderStatus } from '@/models/Order';
import { Product } from '@/models/Product';
import { canTransitionOrder } from '@/lib/order-status';
import { notifyOrderStatusChange } from '@/lib/notifications';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';

const updateOrderSchema = z.object({
  status: z
    .enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'])
    .optional(),
  courier: z
    .object({
      provider: z.string().optional(),
      trackingCode: z.string().optional(),
      consignmentId: z.string().optional(),
      notes: z.string().optional(),
    })
    .optional(),
  adminNote: z.string().optional(),
});

export async function GET(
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
    const db = await connectToDatabase();

    if (db) {
      const isObjectId = mongoose.Types.ObjectId.isValid(id);
      const query = isObjectId ? { _id: id } : { orderNumber: id.toUpperCase() };
      const order = await Order.findOne(query).lean();

      if (!order) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }

      return NextResponse.json({ success: true, order });
    }

    return NextResponse.json({ error: 'Database not connected' }, { status: 503 });
  } catch (error) {
    console.error('Admin order GET error:', error);
    return NextResponse.json({ error: 'Failed to retrieve order' }, { status: 500 });
  }
}

export async function PATCH(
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
    const body = await req.json();
    const parsed = updateOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid update payload', details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { status, courier, adminNote } = parsed.data;
    const db = await connectToDatabase();

    if (db) {
      const isObjectId = mongoose.Types.ObjectId.isValid(id);
      const query = isObjectId ? { _id: id } : { orderNumber: id.toUpperCase() };

      const existingOrder = await Order.findOne(query);
      if (!existingOrder) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }

      if (status && !canTransitionOrder(existingOrder.status, status)) {
        return NextResponse.json({ error: `Cannot move an order from ${existingOrder.status} to ${status}.` }, { status: 409 });
      }
      const updateData: Record<string, unknown> = {};
      const newTimelineEvents = [];

      if (status && status !== existingOrder.status) {
        updateData.status = status;
        if (status === 'delivered') updateData.paymentStatus = 'paid';
        newTimelineEvents.push({
          status: status as OrderStatus,
          timestamp: new Date(),
          note: adminNote
            ? `Order status updated from ${existingOrder.status} to ${status}. Note: ${adminNote}`
            : `Order status updated from ${existingOrder.status} to ${status}.`,
          actor: admin.name || 'Admin',
        });
      } else if (adminNote) {
        newTimelineEvents.push({
          status: existingOrder.status,
          timestamp: new Date(),
          note: adminNote,
          actor: admin.name || 'Admin',
        });
      }

      if (courier) {
        const nextProvider =
          courier.provider !== undefined ? courier.provider : (existingOrder.courier?.provider || '');
        const nextTracking =
          courier.trackingCode !== undefined
            ? courier.trackingCode
            : (existingOrder.courier?.trackingCode || '');
        const nextConsignment =
          courier.consignmentId !== undefined
            ? courier.consignmentId
            : (existingOrder.courier?.consignmentId || '');
        const nextNotes =
          courier.notes !== undefined ? courier.notes : (existingOrder.courier?.notes || '');

        const courierChanged =
          nextProvider !== (existingOrder.courier?.provider || '') ||
          nextTracking !== (existingOrder.courier?.trackingCode || '') ||
          nextConsignment !== (existingOrder.courier?.consignmentId || '') ||
          nextNotes !== (existingOrder.courier?.notes || '');

        if (courierChanged) {
          updateData.courier = {
            provider: nextProvider,
            trackingCode: nextTracking,
            consignmentId: nextConsignment,
            notes: nextNotes,
          };

          if (
            nextTracking &&
            (nextTracking !== existingOrder.courier?.trackingCode ||
              nextProvider !== existingOrder.courier?.provider)
          ) {
            newTimelineEvents.push({
              status: (status || existingOrder.status) as OrderStatus,
              timestamp: new Date(),
              note: `Assigned courier tracking code: ${nextProvider || 'Courier'} - ${nextTracking}`,
              actor: admin.name || 'Admin',
            });
          } else if (
            nextProvider &&
            nextProvider !== 'Manual' &&
            nextProvider !== existingOrder.courier?.provider
          ) {
            newTimelineEvents.push({
              status: (status || existingOrder.status) as OrderStatus,
              timestamp: new Date(),
              note: `Assigned courier partner: ${nextProvider}`,
              actor: admin.name || 'Admin',
            });
          }
        }
      }

      if (Object.keys(updateData).length === 0 && newTimelineEvents.length === 0) {
        return NextResponse.json({
          success: true,
          message: 'No changes detected',
          order: existingOrder.toObject(),
        });
      }

      const updateQuery: Record<string, unknown> = {};
      if (Object.keys(updateData).length > 0) {
        updateQuery.$set = updateData;
      }
      if (newTimelineEvents.length > 0) {
        updateQuery.$push = { timeline: { $each: newTimelineEvents } };
      }

      const session = await mongoose.startSession();
      let updated;
      try {
        updated = await session.withTransaction(async () => {
          // Matching the observed status prevents two admins restoring stock twice.
          const order = await Order.findOneAndUpdate({ ...query, status: existingOrder.status }, updateQuery, { returnDocument: 'after', session }).lean();
          if (!order) throw new Error('ORDER_CHANGED');
          if (status && status !== existingOrder.status && (status === 'cancelled' || status === 'returned')) {
            for (const item of existingOrder.items) {
              const increments: Record<string, number> = { totalStock: item.quantity, salesCount: -item.quantity };
              const productQuery: Record<string, unknown> = { _id: item.productId };
              if (item.variantSku) { productQuery['variants.sku'] = item.variantSku; increments['variants.$.stock'] = item.quantity; }
              const result = await Product.updateOne(productQuery, { $inc: increments }, { session });
              if (result.matchedCount !== 1) throw new Error('RESTOCK_FAILED');
            }
          }
          return order;
        });
      } finally {
        await session.endSession();
      }

      if (updated && status && status !== existingOrder.status) {
        await notifyOrderStatusChange(
          {
            orderNumber: updated.orderNumber,
            status: updated.status,
            totalAmount: updated.totalAmount,
            subtotal: updated.subtotal,
            deliveryFee: updated.deliveryFee,
            discount: updated.discount,
            customer: updated.customer,
            items: updated.items,
            courier: updated.courier,
          },
          existingOrder.status
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Order updated successfully',
        order: updated,
      });
    }

    return NextResponse.json({ error: 'Database not connected. Changes were not saved.' }, { status: 503 });
  } catch (error) {
    if (error instanceof Error && error.message === 'ORDER_CHANGED') return NextResponse.json({ error: 'This order changed. Refresh and try again.' }, { status: 409 });
    console.error('Admin order PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest
) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token || !verifyAdminToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Preserve financial history. Cancellation/return must use the transactional
    // status workflow above so inventory is restored exactly once.
    return NextResponse.json({ error: 'Order history cannot be deleted. Use cancellation or return to update the order and restore inventory.' }, { status: 405, headers: { Allow: 'GET, PATCH' } });
  } catch (error) {
    console.error('Admin order DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete order' }, { status: 500 });
  }
}
