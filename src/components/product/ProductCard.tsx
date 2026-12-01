'use client';

import Link from 'next/link';
import Image from '@/components/product/ProductImage';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Plus, Heart } from 'lucide-react';
import type { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { extractVariantDisplay } from '@/lib/variant-options';

export default function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const { items: savedItems, toggle } = useWishlist();
  const saved = savedItems.some((item) => item.slug === product.slug);
  const { buyNow } = useCart();
  const preview = product.badge === 'Studio preview';
  const soldOut =
    product.totalStock <= 0 ||
    (product.hasVariants && !product.variants.some((variant) => variant.stock > 0));

  function order() {
    if (preview || product.hasVariants) {
      router.push(`/products/${product.slug}`);
      return;
    }
    if (soldOut) return;
    buyNow(product, undefined, 1);
    router.push('/checkout');
  }

  const discount =
    product.compareAtPrice && product.compareAtPrice > product.basePrice
      ? Math.round((1 - product.basePrice / product.compareAtPrice) * 100)
      : 0;
  const badgeText = preview
    ? 'COMING SOON'
    : soldOut
    ? 'SOLD OUT'
    : discount
    ? `−${discount}% OFF`
    : product.badge?.trim() || '';
  const badgeClass = preview
    ? 'is-preview'
    : soldOut
    ? 'is-soldout'
    : discount
    ? 'is-offer'
    : '';
  const { colors, sizes } = product.hasVariants
    ? extractVariantDisplay(product.variants)
    : { colors: [], sizes: [] };

  return (
    <article className="studio-product-card">
      <div className="product-visual">
        <Link href={`/products/${product.slug}`} className="product-image-link" aria-label={`View ${product.title}`}>
          <Image
            src={product.images[0] || '/images/ishara-emblem.png'}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 75vw, (max-width: 1024px) 40vw, 25vw"
            className="product-photo"
          />
          {product.images[1] && (
            <Image
              src={product.images[1]}
              alt=""
              fill
              sizes="(max-width: 640px) 75vw, 25vw"
              className="product-photo product-photo-alt"
            />
          )}
        </Link>
        {badgeText && (
          <span className={`product-badge ${badgeClass}`}>
            {badgeText}
          </span>
        )}
        <button
          type="button"
          className={`product-save ${saved ? 'is-saved' : ''}`}
          aria-label={`${saved ? 'Remove' : 'Save'} ${product.title}`}
          aria-pressed={saved}
          onClick={() => toggle(product)}
        >
          <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
        </button>
        <Link href={`/products/${product.slug}`} className="product-quickview" aria-label={`View ${product.title}`}>
          <ArrowUpRight size={19} />
        </Link>
        <div className="product-hover-strip">
          <span>{preview ? 'PREVIEW COLLECTION' : 'VIEW PRODUCT DETAILS'}</span>
          <ArrowUpRight size={16} />
        </div>
      </div>

      <div className="product-meta">
        <div className="product-meta-line">
          <span>{product.category}</span>
          {(colors.length > 0 || sizes.length > 0) && (
            <div className="product-options">
              {colors.slice(0, 4).map((c) => (
                <span
                  key={c.name}
                  className="color-swatch"
                  title={c.name}
                  style={{ background: c.hex }}
                />
              ))}
              {sizes.slice(0, 3).map((size) => (
                <span key={size}>{size}</span>
              ))}
            </div>
          )}
        </div>
        <Link className="product-title" href={`/products/${product.slug}`}>
          {product.title}
        </Link>
        <div className="product-price-line">
          <div>
            <span className="product-price">৳{product.basePrice.toLocaleString()}</span>
            {discount > 0 && product.compareAtPrice && <del>৳{product.compareAtPrice.toLocaleString()}</del>}
            {preview && <small>preview price</small>}
          </div>
          <button
            className="product-order-button"
            disabled={!preview && soldOut}
            aria-label={preview ? `View ${product.title}` : `Quick order ${product.title}`}
            onClick={order}
          >
            {preview ? <ArrowUpRight size={17} /> : <Plus size={17} />}
          </button>
        </div>
      </div>
    </article>
  );
}
