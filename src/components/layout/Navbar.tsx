'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { Search, ShoppingBag, Menu, X, ArrowUpRight, Truck, Wallet, RotateCcw, Phone, Heart, UserRound } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { useWishlist } from '@/context/WishlistContext';
import { useCustomer } from '@/context/CustomerContext';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems, setIsCartOpen } = useCart();
  const { settings } = useStore();
  const { items: saved } = useWishlist();
  const { customer } = useCustomer();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState('');

  if (pathname.startsWith('/admin')) return null;

  const links = [
    ['Home', '/'],
    ['Shop', '/shop'],
    ['About', '/about'],
    ['Contact', '/contact'],
  ];

  function submit(event: FormEvent) {
    event.preventDefault();
    if (query.trim()) {
      router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
      setSearch(false);
      setMenu(false);
    }
  }

  const announcement = (
    <>
      {settings.announcementText && (
        <>
          <span>{settings.announcementText}</span>
          <i />
        </>
      )}
      <span><Truck size={12} />Nationwide Delivery</span>
      <i />
      <span><Wallet size={12} />Cash on Delivery</span>
      <i />
      <Link href="/return-refund-policy"><RotateCcw size={12} />Returns & Exchanges</Link>
      <i />
      <a href={`tel:${settings.phone.replace(/[^+0-9]/g, '')}`}><Phone size={12} />Call: {settings.phone}</a>
    </>
  );

  return (
    <header className="studio-header compact-header">
      <div className="studio-topbar">
        <div className="announcement-window">
          <div className="announcement-track">
            <div className="announcement-group">{announcement}</div>
            <div className="announcement-group announcement-copy" aria-hidden="true" inert>{announcement}</div>
          </div>
        </div>
        <Link className="announcement-order" href="/track-order">
          Track order <ArrowUpRight size={12} />
        </Link>
      </div>

      <div className="studio-nav">
        <Link className="compact-brand" href="/" aria-label="Ishara home" onClick={() => setMenu(false)}>
          <Image
            src="/images/ishara-emblem.png"
            alt=""
            width={36}
            height={36}
            loading="eager"
            className="h-8 w-8 sm:h-9 sm:w-9 object-contain shrink-0"
          />
          <Image
            src="/images/ishara-wordmark.png"
            alt="ISHARA"
            width={125}
            height={30}
            loading="eager"
            className="h-6 sm:h-7 w-auto object-contain"
          />
        </Link>

        <nav aria-label="Main navigation" className="desktop-nav">
          {links.map(([label, href]) => (
            <Link
              href={href}
              key={label}
              className={(href === '/' ? pathname === '/' : pathname.startsWith(href)) ? 'is-active' : ''}
            >
              {label}
            </Link>
          ))}
        </nav>

        <form className="header-search" onSubmit={submit}>
          <Search size={15} />
          <input
            aria-label="Search products"
            placeholder="Search products…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="submit" aria-label="Submit search">
            <ArrowUpRight size={13} />
          </button>
        </form>

        <div className="nav-actions">
          <button
            className="mobile-search-toggle"
            aria-label="Open product search"
            aria-expanded={search}
            onClick={() => setSearch(!search)}
          >
            <Search size={19} />
          </button>

          <Link
            className="nav-saved"
            href="/wishlist"
            aria-label={`Saved products${saved.length ? `, ${saved.length} items` : ''}`}
          >
            <Heart size={19} />
            {saved.length > 0 && <span>{saved.length}</span>}
          </Link>

          <Link
            href={customer ? '/account' : '/login'}
            aria-label={customer ? 'My account' : 'Sign in or create account'}
            title={customer ? `Account (${customer.name})` : 'Sign in'}
            className="nav-orders"
          >
            <UserRound size={19} />
          </Link>

          <button
            className="nav-bag"
            aria-label={`View shopping bag${totalItems ? `, ${totalItems} items` : ''}`}
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingBag size={19} />
            <span className="bag-count">{totalItems}</span>
          </button>

          <button
            className="mobile-nav-toggle"
            aria-label={menu ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {search && (
        <form className="studio-search" onSubmit={submit}>
          <Search size={18} />
          <input
            type="search"
            autoFocus
            aria-label="Search the collection"
            placeholder="Search dresses, beauty, accessories…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="submit">Search</button>
          <button type="button" aria-label="Close search" onClick={() => setSearch(false)}>
            <X size={18} />
          </button>
        </form>
      )}

      {menu && (
        <nav className="studio-mobile-menu" aria-label="Mobile navigation">
          {[
            ...links,
            ['Dresses', '/shop?category=dresses'],
            ['Beauty', '/shop?category=beauty'],
            [customer ? 'My account' : 'Sign in', customer ? '/account' : '/login'],
            ['Track order', '/track-order'],
            ['Saved items', '/wishlist'],
          ].map(([label, href]) => (
            <Link href={href} key={label} onClick={() => setMenu(false)}>
              {label}
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
