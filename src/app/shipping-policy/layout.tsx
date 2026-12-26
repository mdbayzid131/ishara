import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shipping & Delivery Policy | Ishara',
  description: 'Cash on Delivery shipping times and delivery charges across Bangladesh from Ishara.',
};

export default function ShippingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
