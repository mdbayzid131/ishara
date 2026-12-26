import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Us | Ishara',
  description:
    'Need help with a product, order, or delivery? Contact the Ishara support team via message, phone, WhatsApp, or email.',
  openGraph: {
    title: 'Contact Us | Ishara',
    description:
      'Need help with a product, order, or delivery? Contact the Ishara support team via message, phone, WhatsApp, or email.',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
