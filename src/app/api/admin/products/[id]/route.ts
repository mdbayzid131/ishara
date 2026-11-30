import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db/connect';
import { Product } from '@/models/Product';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';

const updateProductSchema = z.object({
  title: z.string().trim().min(2).optional(),
  slug: z.string().trim().min(2).transform((v) => v.toLowerCase()).optional(),
  shortDescription: z.string().optional(),
  description: z.string().optional(),
  category: z.string().min(1).optional(),
  categorySlug: z.string().min(1).transform((v) => v.toLowerCase().trim()).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  basePrice: z.number().positive().optional(),
  compareAtPrice: z.union([z.number().positive(), z.null()]).optional(),
  images: z.array(z.string().min(1)).optional(),
  totalStock: z.number().int().min(0).optional(),
  badge: z.string().optional(),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  highlights: z.array(z.string()).optional(),
  hasVariants: z.boolean().optional(),
  variants: z
    .array(
      z.object({
        sku: z.string().min(1),
        name: z.string().min(1),
        price: z.union([z.number().min(0), z.null()]).optional(),
        stock: z.number().int().min(0),
      })
    )
    .optional(),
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
    const body = await req.json();
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid update payload', details: parsed.error.format() },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();
    if (db) {
      const isObjectId = mongoose.Types.ObjectId.isValid(id);
      const query = isObjectId ? { _id: id } : { slug: id };

      const existing = await Product.findOne(query).lean();
      if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      const updateData: Record<string, unknown> = { ...parsed.data };
      const unsetData: Record<string, 1> = {};
      if (parsed.data.compareAtPrice === null) {
        delete updateData.compareAtPrice;
        unsetData.compareAtPrice = 1;
      }
      if (parsed.data.variants) {
        updateData.variants = parsed.data.variants.map((variant) => {
          const prev = existing.variants.find((previous) => previous.sku === variant.sku);
          const merged = { ...prev, ...variant };
          if (variant.price === null) delete merged.price;
          return merged;
        });
      }

      // If variants are provided, recompute totalStock
      if (parsed.data.variants && parsed.data.variants.length > 0) {
        updateData.totalStock = parsed.data.variants.reduce((acc, v) => acc + (v.stock || 0), 0);
      }

      const mongoUpdate: Record<string, unknown> = { $set: updateData };
      if (Object.keys(unsetData).length > 0) mongoUpdate.$unset = unsetData;

      const updated = await Product.findOneAndUpdate(query, mongoUpdate, { returnDocument: 'after', runValidators: true }).lean();

      if (!updated) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        message: 'Product updated successfully',
        product: updated,
      });
    }

    return NextResponse.json({ error: 'Database not connected. Changes were not saved.' }, { status: 503 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      return NextResponse.json({ error: 'A product with this URL slug already exists.' }, { status: 409 });
    }
    console.error('Admin product PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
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
    const db = await connectToDatabase();
    if (db) {
      const isObjectId = mongoose.Types.ObjectId.isValid(id);
      const query = isObjectId ? { _id: id } : { slug: id };

      // Retain inventory identity so existing orders can still be returned/cancelled.
      const archived = await Product.findOneAndUpdate(query, { $set: { status: 'archived' } }, { runValidators: true });
      if (!archived) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, message: 'Product archived. Existing order history and stock records are preserved.' });
    }

    return NextResponse.json({ error: 'Database not connected. Changes were not saved.' }, { status: 503 });
  } catch (error) {
    console.error('Admin product DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}
