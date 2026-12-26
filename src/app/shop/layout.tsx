import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shop All Products | Ishara',
  description:
    'Explore handcrafted handbags, jewelry, fashion, and beauty essentials in Bangladesh with 100% Cash on Delivery.',
  openGraph: {
    title: 'Shop All Products | Ishara',
    description:
      'Explore handcrafted handbags, jewelry, fashion, and beauty essentials in Bangladesh with 100% Cash on Delivery.',
  },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
