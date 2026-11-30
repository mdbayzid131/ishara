'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Truck, PackageCheck, Headphones, Wallet, Sparkle } from 'lucide-react';
import CampaignHero from '@/components/home/CampaignHero';
import CollectionRail from '@/components/home/CollectionRail';
import ProductCard from '@/components/product/ProductCard';
import type { Product } from '@/types';

interface HomeClientProps {
  collection: Product[];
  secondary: Product[];
  previewOnly: boolean;
  secondaryPreview: boolean;
}

const worlds = [
  { name: 'The dress edit', label: 'DRESS FOR YOURSELF', image: '/images/editorial/ivory-dress.webp', href: '/shop?category=dresses', className: 'world-dress' },
  { name: 'Beauty, your way', label: 'THE EVERYDAY RITUAL', image: '/images/editorial/rose-lip.webp', href: '/shop?category=beauty', className: 'world-beauty' },
  { name: 'After-dark elegance', label: 'A DIFFERENT KIND OF DRAMA', image: '/images/editorial/noir-dress.webp', href: '/products/noir-muse-satin-dress', className: 'world-noir' },
];

export default function HomeClient({
  collection,
  secondary,
  previewOnly,
  secondaryPreview,
}: HomeClientProps) {
  return (
    <div className="studio-home">
      <div className="hero-frame">
        <CampaignHero />
      </div>

      <section className="service-strip studio-section" aria-label="Shopping with Ishara">
        {[
          { icon: Truck, title: 'Nationwide delivery', detail: 'Fast delivery across Bangladesh' },
          { icon: Wallet, title: 'Cash on delivery', detail: 'Pay cash when your parcel arrives' },
          { icon: PackageCheck, title: 'Check before paying', detail: 'Inspect parcel at your doorstep' },
          { icon: Headphones, title: 'Easy support', detail: 'Call or WhatsApp anytime' },
        ].map(({ icon: Icon, title, detail }) => (
          <div className="service-item" key={title}>
            <span className="service-icon">
              <Icon size={22} strokeWidth={1.4} />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="studio-section worlds-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              <span className="red-dash" />
              A WORLD OF YOUR OWN
            </p>
            <h2>
              Choose your <em>mood.</em>
            </h2>
          </div>
          <Link className="text-link" href="/shop">
            All collections <ArrowRight size={17} />
          </Link>
        </div>
        <div className="worlds-grid">
          {worlds.map((world, index) => (
            <Link className={`world-card ${world.className}`} href={world.href} key={world.name}>
              <Image
                src={world.image}
                alt={world.name}
                fill
                sizes="(max-width: 640px) 82vw, 33vw"
                className="world-image"
              />
              <div className="world-shade" />
              <span className="world-index">0{index + 1}</span>
              <div className="world-caption">
                <div>
                  <span>{world.label}</span>
                  <h3>{world.name}</h3>
                </div>
                <span className="world-arrow">
                  <ArrowUpRight size={22} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {collection.length > 0 && <CollectionRail products={collection} previewOnly={previewOnly} />}

      <div className="studio-marquee" aria-label="Wear your mood. Own your moment. Made for you.">
        <div className="marquee-track">
          {[0, 1, 2, 3].map((index) => (
            <span key={index} aria-hidden={index > 0}>
              WEAR YOUR MOOD <Sparkle /> OWN YOUR MOMENT <Sparkle /> MADE FOR YOU <Sparkle />
            </span>
          ))}
        </div>
      </div>

      <section className="beauty-story studio-section">
        <div className="beauty-story-image">
          <Image
            src="/images/editorial/beauty-campaign.webp"
            alt="Original Ishara beauty campaign: lipstick, serum and beauty essentials styled on sculptural stone"
            fill
            sizes="(max-width: 768px) 100vw, 60vw"
          />
          <span className="image-credit">ISHARA STUDIO / BEAUTY NOTES, 01</span>
        </div>
        <div className="beauty-story-copy">
          <p className="eyebrow">
            <span className="red-dash" />
            LESS ROUTINE. MORE RITUAL.
          </p>
          <h2>
            Little things.
            <br />
            <em>Beautiful feeling.</em>
          </h2>
          <p>
            A favourite shade. A quiet moment. A little something that feels entirely like you. Meet our first beauty concepts, imagined in the Ishara studio.
          </p>
          <Link className="studio-button" href="/shop?category=beauty">
            Meet your beauty edit <ArrowUpRight size={17} />
          </Link>
          <div className="story-signature">
            The everyday, elevated.
            <span>— ISHARA</span>
          </div>
        </div>
      </section>

      {secondary.length > 0 && (
        <section className="studio-section new-edit">
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                <span className="red-dash" />
                {secondaryPreview ? 'COMING SOON' : 'MORE TO DISCOVER'}
              </p>
              <h2>
                {secondaryPreview ? (
                  <>
                    The studio <em>preview.</em>
                  </>
                ) : (
                  <>
                    More to <em>love.</em>
                  </>
                )}
              </h2>
            </div>
            <span className="section-aside">
              {secondaryPreview
                ? 'Concept previews — coming soon.'
                : 'In-stock products ready for Cash on Delivery.'}
            </span>
          </div>
          <div className="studio-product-grid">
            {secondary.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <section className="studio-section closing-note">
        <span className="eyebrow">THE ISHARA WAY</span>
        <h2>
          Good style doesn’t shout.
          <br />
          It feels like <em>you.</em>
        </h2>
        <Link href="/about" className="text-link">
          Get to know Ishara <ArrowRight size={17} />
        </Link>
      </section>

      <section className="studio-section studio-faq">
        <div>
          <p className="eyebrow">
            <span className="red-dash" />
            QUICK HELP
          </p>
          <h2>
            How ordering <em>works.</em>
          </h2>
        </div>
        <div className="studio-faq-list">
          {[
            [
              'How do I place an order?',
              'Pick a product and size/color, click Order Now or Add to Bag, then enter your name, mobile number, and delivery address. No account or advance payment is needed.',
            ],
            [
              'Can I pay cash when it arrives?',
              'Yes. All in-stock products support 100% Cash on Delivery across Bangladesh. You can check the parcel before paying the delivery rider.',
            ],
            [
              'What does "Coming Soon" / Studio Preview mean?',
              'These are upcoming Ishara concepts. You can preview the designs now, and they will be available to order once stock arrives.',
            ],
          ].map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <span>+</span>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
          <Link href="/contact" className="text-link">
            Still have a question? Message or WhatsApp us <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  );
}
