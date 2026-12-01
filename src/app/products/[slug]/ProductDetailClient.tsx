'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from '@/components/product/ProductImage';
import Link from 'next/link';
import {
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  ShoppingBag,
  Zap,
  Check,
  Plus,
  Minus,
  ChevronRight,
  PackageCheck,
  MessageCircle,
} from 'lucide-react';
import type { Product, ProductVariant } from '@/types';
import { useCart } from '@/context/CartContext';
import ProductCard from '@/components/product/ProductCard';
import { useStore } from '@/context/StoreContext';
import { trackViewContent, trackAddToCart } from '@/lib/tracking/pixel';
import { resolveVariantColorHex } from '@/lib/variant-options';

export default function ProductDetailClient({ product }: { product: Product }) {
  const router = useRouter();
  const { settings } = useStore();
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const { addToCart, buyNow } = useCart();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageOverride, setImageOverride] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    product.hasVariants
      ? product.variants.find((variant) => variant.stock > 0) || product.variants[0]
      : undefined
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'shipping'>('desc');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/products?limit=8', { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (!controller.signal.aborted && data.success) setRelatedProducts(data.products);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const currentPrice = selectedVariant?.price ?? product.basePrice;
  const currentStock = selectedVariant ? selectedVariant.stock : product.totalStock;
  const isStudioPreview = product.badge === 'Studio preview';
  const isOutOfStock = currentStock <= 0;
  const canOrder = !isStudioPreview && !isOutOfStock;

  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > currentPrice
      ? Math.round(((product.compareAtPrice - currentPrice) / product.compareAtPrice) * 100)
      : 0;

  const waDigits = settings.phone.replace(/\D/g, '').replace(/^0/, '880');
  const waText = encodeURIComponent(
    `Hello Ishara, I would like to ask / order: ${product.title}${selectedVariant ? ` (${selectedVariant.name})` : ''} — ৳${currentPrice}`
  );

  const lastViewed = useRef('');
  useEffect(() => {
    const key = product.slug + ':' + currentPrice;
    if (lastViewed.current !== key) {
      lastViewed.current = key;
      trackViewContent({
        id: product.id,
        slug: product.slug,
        title: product.title,
        price: currentPrice,
        category: product.category,
      });
    }
  }, [product, currentPrice]);

  const handleBuyNow = () => {
    if (!canOrder) return;
    buyNow(product, selectedVariant, Math.min(quantity, currentStock));
    trackAddToCart({
      title: product.title,
      sku: selectedVariant?.sku || product.slug,
      price: currentPrice,
      quantity,
    });
    router.push('/checkout');
  };

  const handleAddToCart = () => {
    if (!canOrder) return;
    addToCart(product, selectedVariant, Math.min(quantity, currentStock));
    trackAddToCart({
      title: product.title,
      sku: selectedVariant?.sku || product.slug,
      price: currentPrice,
      quantity,
    });
  };

  const jsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.title,
    image: product.images,
    description: product.shortDescription,
    brand: {
      '@type': 'Brand',
      name: 'Ishara',
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: currentPrice,
      availability: currentStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  return (
    <div className="studio-detail reference-detail pb-24 lg:pb-16 pt-4 sm:pt-8 bg-subtle">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <nav className="flex items-center gap-1.5 text-xs text-muted">
          <Link href="/" className="hover:text-brand-ink transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3 h-3" />
          <Link href="/shop" className="hover:text-brand-ink transition-colors">
            Shop
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-ink font-medium truncate max-w-xs">{product.title}</span>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="reference-product-layout grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left Column: Image Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-subtle border border-line">
              <Image
                src={
                  imageOverride ||
                  selectedVariant?.image ||
                  product.images?.[selectedImageIndex] ||
                  product.images?.[0] ||
                  '/images/ishara-logo.png'
                }
                alt={product.title}
                loading="eager"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
                className="object-cover object-center"
              />

              {(isStudioPreview || isOutOfStock || product.badge) && (
                <span
                  className={`absolute top-4 left-4 px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wider shadow-sm ${
                    isStudioPreview
                      ? 'bg-page/95 text-ink border border-line'
                      : isOutOfStock
                      ? 'bg-red-600 text-on-primary'
                      : 'bg-brand text-on-primary'
                  }`}
                >
                  {isStudioPreview ? 'COMING SOON' : isOutOfStock ? 'SOLD OUT' : product.badge}
                </span>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto no-scrollbar py-1">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`View image ${idx + 1} of ${product.title}`}
                    onClick={() => {
                      setSelectedImageIndex(idx);
                      setImageOverride(img);
                    }}
                    className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      selectedImageIndex === idx
                        ? 'border-brand ring-2 ring-brand/20'
                        : 'border-line opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Image src={img} alt="" fill sizes="80px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Buy Box & Product Info */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold text-brand-ink uppercase tracking-wider">
                  {product.category}
                </span>
                {product.reviewsCount > 0 && (
                  <div className="flex items-center gap-1 bg-subtle px-2.5 py-1 rounded-full border border-line">
                    <Star className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
                    <span className="text-xs font-bold text-ink">{product.rating}</span>
                    <span className="text-[11px] text-muted">({product.reviewsCount} reviews)</span>
                  </div>
                )}
              </div>

              <h1 className="text-xl sm:text-3xl font-extrabold text-ink leading-tight">
                {product.title}
              </h1>

              <p className="text-xs sm:text-sm text-muted mt-2.5 leading-relaxed">
                {product.shortDescription}
              </p>

              {/* Pricing Box */}
              <div className="reference-pricing mt-5 flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-black text-brand-ink">
                  ৳{currentPrice.toLocaleString()} BDT{' '}
                  {isStudioPreview && <small className="text-xs font-normal text-muted">Preview price</small>}
                </span>
                {discountPercent > 0 && product.compareAtPrice && (
                  <>
                    <span className="text-sm text-muted line-through">
                      ৳{product.compareAtPrice.toLocaleString()}
                    </span>
                    <span className="px-2 py-0.5 bg-brand text-on-primary text-[11px] font-bold rounded-full">
                      SAVE {discountPercent}%
                    </span>
                  </>
                )}
              </div>

              {/* Variant Picker */}
              {product.hasVariants && (
                <div className="mt-6 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-ink uppercase tracking-wider">
                      Select Option:{' '}
                      <span className="text-brand-ink font-semibold">{selectedVariant?.name}</span>
                    </span>
                    <span className="text-[11px] text-muted">SKU: {selectedVariant?.sku}</span>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {product.variants.map((variant: ProductVariant) => {
                      const isSelected = selectedVariant?.sku
                        ? selectedVariant.sku === variant.sku
                        : selectedVariant?.id === (variant.id || (variant as unknown as { _id?: string })._id);
                      const variantOutOfStock = variant.stock <= 0;
                      const swatchHex = resolveVariantColorHex(
                        variant.attributes?.color,
                        variant.attributes?.colorHex
                      );
                      return (
                        <button
                          key={variant.sku || variant.id || (variant as unknown as { _id?: string })._id}
                          type="button"
                          onClick={() => {
                            setSelectedVariant(variant);
                            setQuantity(1);
                            setImageOverride(null);
                          }}
                          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all border ${
                            isSelected
                              ? 'border-brand bg-brand text-on-primary shadow-xs'
                              : variantOutOfStock
                              ? 'border-line bg-subtle text-muted opacity-70 hover:opacity-100'
                              : 'border-line bg-surface text-ink hover:bg-subtle'
                          }`}
                        >
                          {swatchHex && (
                            <span
                              className="w-3 h-3 rounded-full border border-line shrink-0"
                              style={{ backgroundColor: swatchHex }}
                            />
                          )}
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                          <span className={variantOutOfStock ? 'line-through' : ''}>{variant.name}</span>
                          {variantOutOfStock && (
                            <span className="text-[10px] font-normal opacity-90">(Sold out)</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity Stepper & Stock Status */}
              {isStudioPreview ? (
                <div className="mt-6">
                  <span className="inline-flex items-center gap-1.5 text-xs text-amber-800 font-semibold bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-xl">
                    Coming Soon · Preview only — direct ordering is not available yet
                  </span>
                </div>
              ) : (
                <div className="mt-6 flex items-center gap-6">
                  <div>
                    <span className="text-xs font-bold text-ink uppercase tracking-wider block mb-2">
                      Quantity
                    </span>
                    <div className="flex items-center border border-line rounded-xl bg-surface shadow-xs">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1}
                        className="p-2 text-muted hover:text-brand-ink disabled:opacity-40"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-4 text-sm font-bold text-ink">{quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQuantity(Math.min(currentStock, quantity + 1))}
                        disabled={quantity >= currentStock}
                        className="p-2 text-muted hover:text-brand-ink disabled:opacity-40"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-5">
                    {currentStock > 5 ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-semibold bg-emerald-50 px-3 py-1.5 rounded-full">
                        <PackageCheck className="w-4 h-4" /> In Stock (Cash on Delivery)
                      </span>
                    ) : currentStock > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 font-semibold bg-amber-50 px-3 py-1.5 rounded-full">
                        🔥 Only {currentStock} left in stock!
                      </span>
                    ) : (
                      <span className="text-xs text-red-600 font-semibold bg-red-50 px-3 py-1.5 rounded-full">
                        Currently Out of Stock
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Big CTA Action Buttons */}
              <div className="mt-8 space-y-3">
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={!canOrder}
                  className="w-full py-4 px-6 bg-brand hover:bg-brand-hover disabled:bg-gray-300 disabled:text-ink text-on-primary font-extrabold text-sm sm:text-base rounded-2xl flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all transform active:scale-[0.99]"
                >
                  <Zap className="w-5 h-5 fill-current" />
                  <span>
                    {isStudioPreview
                      ? 'COMING SOON · PREVIEW ONLY'
                      : isOutOfStock
                      ? 'CURRENTLY OUT OF STOCK'
                      : 'ORDER NOW — CASH ON DELIVERY'}
                  </span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!canOrder}
                    className="w-full py-3.5 px-6 bg-surface hover:bg-brand-soft disabled:opacity-50 border-2 border-brand text-brand-ink font-bold text-sm rounded-2xl flex items-center justify-center gap-2 transition-all"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isStudioPreview ? 'Coming Soon' : isOutOfStock ? 'Out of Stock' : 'Add to Bag'}</span>
                  </button>

                  <a
                    href={`https://wa.me/${waDigits}?text=${waText}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3.5 px-6 bg-surface hover:bg-emerald-50 border border-line text-ink font-bold text-sm rounded-2xl flex items-center justify-center gap-2 transition-all"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    <span>{isStudioPreview ? 'Inquire / Pre-Book on WhatsApp' : 'Order / Ask on WhatsApp'}</span>
                  </a>
                </div>
              </div>

              {/* Delivery & Trust Guarantee Badges */}
              <div className="mt-6 p-4 rounded-2xl bg-subtle border border-line space-y-2 text-xs">
                <div className="flex items-center gap-2 text-ink font-medium">
                  <Truck className="w-4 h-4 text-brand-ink shrink-0" />
                  <span>
                    <strong>Inside Dhaka:</strong> ৳{settings.insideDhakaFee} (1–2 days) |{' '}
                    <strong>Outside Dhaka:</strong> ৳{settings.outsideDhakaFee} (2–4 days)
                  </span>
                </div>
                <div className="flex items-center gap-2 text-ink font-medium">
                  <ShieldCheck className="w-4 h-4 text-brand-ink shrink-0" />
                  <span>
                    <strong>Check before paying:</strong> Inspect your parcel in front of the delivery rider.
                  </span>
                </div>
                <div className="flex items-center gap-2 text-ink font-medium">
                  <RotateCcw className="w-4 h-4 text-brand-ink shrink-0" />
                  <span>
                    <strong>7 Days Easy Exchange:</strong> Quick WhatsApp support ({settings.phone}).
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Tabs */}
        <div className="mt-12 bg-surface rounded-3xl border border-line p-6 sm:p-10 shadow-xs">
          <div className="flex border-b border-line gap-6 text-sm font-bold">
            <button
              onClick={() => setActiveTab('desc')}
              className={`pb-3 border-b-2 transition-all ${
                activeTab === 'desc' ? 'border-brand text-brand-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Product Description
            </button>
            <button
              onClick={() => setActiveTab('shipping')}
              className={`pb-3 border-b-2 transition-all ${
                activeTab === 'shipping' ? 'border-brand text-brand-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Delivery & Returns
            </button>
          </div>

          <div className="pt-6">
            {activeTab === 'desc' && (
              <div className="space-y-6">
                <p className="text-sm text-muted leading-relaxed whitespace-pre-line">{product.description}</p>

                {product.highlights && product.highlights.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-ink uppercase tracking-wider mb-3">Key Highlights</h4>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted">
                      {product.highlights.map((h, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-brand-ink shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'shipping' && (
              <div className="space-y-4 text-xs sm:text-sm text-muted leading-relaxed">
                <p>
                  We deliver across Bangladesh with Pathao, Steadfast, and RedX to ensure fast and safe doorstep delivery.
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Dhaka City:</strong> ৳{settings.insideDhakaFee} delivery charge (within 24–48 hours).
                  </li>
                  <li>
                    <strong>Outside Dhaka (All Bangladesh):</strong> ৳{settings.outsideDhakaFee} delivery charge (within 2–4 business days).
                  </li>
                  <li>
                    <strong>Free Delivery:</strong> Orders of ৳{settings.freeShippingThreshold.toLocaleString()} or more qualify for FREE delivery inside Dhaka.
                  </li>
                  <li>
                    <strong>Check Before Paying:</strong> You can inspect your item before paying cash to the rider.
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* You May Also Like */}
        <div className="mt-16">
          <div className="mb-8">
            <h3 className="text-xl sm:text-2xl font-extrabold text-ink">You May Also Like</h3>
            <p className="text-xs text-muted mt-0.5">More pieces from our collection:</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {relatedProducts
              .filter((item) => item.id !== product.id)
              .slice(0, 4)
              .map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Bar on Mobile */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-surface/95 backdrop-blur-md border-t border-line p-3 shadow-2xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom duration-300">
        <div>
          <span className="text-[11px] text-muted block">{isStudioPreview ? 'Coming soon' : 'Cash on Delivery'}</span>
          <span className="text-base font-extrabold text-brand-ink">৳{currentPrice.toLocaleString()}</span>
        </div>

        {isStudioPreview ? (
          <a
            href={`https://wa.me/${waDigits}?text=${waText}`}
            target="_blank"
            rel="noreferrer"
            className="flex-1 py-3 px-4 bg-brand text-on-primary font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            <span>PRE-BOOK ON WHATSAPP</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={!canOrder}
            className="flex-1 py-3 px-4 bg-brand disabled:bg-gray-300 disabled:text-ink text-on-primary font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5"
          >
            <Zap className="w-4 h-4 fill-current" />
            <span>{isOutOfStock ? 'OUT OF STOCK' : 'ORDER NOW (COD)'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
