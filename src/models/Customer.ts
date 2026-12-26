import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICustomer extends Document {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  defaultAddress?: string;
  defaultDeliveryZone?: 'inside_dhaka' | 'outside_dhaka';
  isEmailVerified: boolean;
  otpHash?: string;
  otpExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, unique: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    defaultAddress: { type: String, default: '', trim: true },
    defaultDeliveryZone: {
      type: String,
      enum: ['inside_dhaka', 'outside_dhaka'],
      default: 'inside_dhaka',
    },
    isEmailVerified: { type: Boolean, default: true },
    otpHash: { type: String },
    otpExpiresAt: { type: Date },
  },
  { timestamps: true }
);

if (
  process.env.NODE_ENV !== 'production' &&
  mongoose.models.Customer &&
  !mongoose.models.Customer.schema.path('otpHash')
) {
  delete mongoose.models.Customer;
}

export const Customer: Model<ICustomer> =
  mongoose.models.Customer || mongoose.model<ICustomer>('Customer', CustomerSchema);
