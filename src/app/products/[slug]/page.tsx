import type { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { getPublishedProduct } from '@/lib/published-product';
import ProductDetailClient from './ProductDetailClient';

type Props = { params: Promise<{ slug: string }> };
// Product existence must be resolved before committing a success response.
export const instant = false;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const product = await getPublishedProduct(slug);
  if (!product) notFound();
  const description = (product.shortDescription || product.description.replace(/<[^>]*>/g, '') || product.title).slice(0, 160);
  const url = '/products/' + product.slug;
  const images = product.images.length ? [product.images[0]] : ['/images/ishara-logo.png'];
  return { title: product.title + ' | Ishara', description, alternates: { canonical: url }, openGraph: { title: product.title, description, url, images, type: 'website' }, twitter: { card: 'summary_large_image', title: product.title, description, images } };
}
export default async function ProductPage({ params }: Props) {
  await connection();
  const { slug } = await params;
  const product = await getPublishedProduct(slug);
  if (!product) notFound();
  return <ProductDetailClient key={product.slug} product={product} />;
}
