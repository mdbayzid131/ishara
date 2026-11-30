'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import Link from 'next/link';
import ProductCard from '@/components/product/ProductCard';
import type { Product } from '@/types';

export default function CollectionRail({
  products,
  previewOnly = false,
}: {
  products: Product[];
  previewOnly?: boolean;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState('all');
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const categories = [...new Map(products.map((product) => [product.categorySlug, product.category])).entries()];
  const filtered = products.filter((product) => filter === 'all' || product.categorySlug === filter);

  function move(direction: number) {
    const element = rail.current;
    if (!element) return;
    const width = element.firstElementChild?.getBoundingClientRect().width || 300;
    const gap = Number.parseFloat(window.getComputedStyle(element).columnGap) || 0;
    const next = element.scrollLeft + direction * (width + gap);
    const maximum = element.scrollWidth - element.clientWidth;
    element.scrollTo({
      left: direction > 0 && element.scrollLeft >= maximum - 2 ? 0 : Math.min(maximum, Math.max(0, next)),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  useLayoutEffect(() => {
    rail.current?.scrollTo({ left: 0, behavior: 'instant' });
  }, [filter]);

  useEffect(() => {
    if (paused || hovered || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) move(1);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, hovered, filter]);

  return (
    <section className="studio-section collection-section" aria-labelledby="collection-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">
            <span className="red-dash" />
            THE NEW PERSPECTIVE
          </p>
          <h2 id="collection-heading">
            Find your <em>signature.</em>
          </h2>
        </div>
        <Link className="text-link" href="/shop">
          Explore all pieces <ArrowRight size={17} />
        </Link>
      </div>

      <div className="collection-toolbar">
        <div className="collection-tabs" role="group" aria-label="Filter featured collection">
          {[['all', 'All pieces'], ...categories].map(([value, label]) => (
            <button
              key={value}
              className={filter === value ? 'is-active' : ''}
              aria-pressed={filter === value}
              onClick={() => {
                setFilter(value);
                rail.current?.scrollTo({ left: 0 });
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="rail-controls">
          <button
            aria-label={paused ? 'Play collection scrolling' : 'Pause collection scrolling'}
            aria-pressed={paused}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <button aria-label="Previous products" onClick={() => move(-1)}>
            <ArrowLeft size={17} />
          </button>
          <button aria-label="Next products" onClick={() => move(1)}>
            <ArrowRight size={17} />
          </button>
        </div>
      </div>

      <div
        ref={rail}
        className="collection-rail"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setHovered(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHovered(false);
        }}
      >
        {filtered.map((product) => (
          <div className="rail-item" key={product.id}>
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      <div className="collection-footnote">
        <span>{previewOnly ? 'THE STUDIO PREVIEW' : 'THE ISHARA COLLECTION'}</span>
        <span>
          {previewOnly
            ? 'Concept previews — coming soon.'
            : 'Available pieces. Choose your favourite and order with Cash on Delivery.'}
        </span>
      </div>
    </section>
  );
}
