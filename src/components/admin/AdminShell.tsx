'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Layers,
  Settings,
  Megaphone,
  LogOut,
  ExternalLink,
  Store,
  Menu,
  X,
  Loader2,
} from 'lucide-react';

export default function AdminShell({
  children,
  initialAuthenticated = false,
}: {
  children: React.ReactNode;
  initialAuthenticated?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(
    initialAuthenticated ? true : null
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    if (isLoginPage) {
      return;
    }

    let isMounted = true;
    fetch('/api/admin/auth/me')
      .then((res) => {
        if (!res.ok) {
          throw new Error('Unauthenticated');
        }
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          if (data.authenticated) {
            setIsAuthenticated(true);
          } else {
            setIsAuthenticated(false);
            router.push('/admin/login');
          }
        }
      })
      .catch(() => {
        if (isMounted) {
          setIsAuthenticated(false);
          router.push('/admin/login');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [pathname, isLoginPage, router]);

  useEffect(() => {
    queueMicrotask(() => setIsMobileMenuOpen(false));
  }, [pathname]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-inverse flex flex-col items-center justify-center p-4">
        <div className="relative w-40 h-14 mb-4 animate-pulse">
          <Image
            src="/images/ishara-logo.png"
            alt="Ishara Admin"
            fill
            loading="eager"
            sizes="160px"
            className="object-contain brightness-125"
          />
        </div>
        <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-brand-ink" />
          <span>Verifying admin session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error(e);
    } finally {
      router.push('/admin/login');
    }
  };

  const navItems = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { name: 'Products & Stock', href: '/admin/products', icon: ShoppingBag },
    { name: 'Orders & COD', href: '/admin/orders', icon: Package },
    { name: 'Categories', href: '/admin/categories', icon: Layers },
    { name: 'Campaigns & Promos', href: '/admin/campaigns', icon: Megaphone },
    { name: 'Store Settings', href: '/admin/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-page flex flex-col md:flex-row">
      {/* Mobile Header Bar */}
      <div className="md:hidden print:hidden bg-inverse border-b border-inverse-line px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="relative w-28 h-8">
          <Image
            src="/images/ishara-logo.png"
            alt="Ishara Admin"
            fill
            loading="eager"
            sizes="112px"
            className="object-contain brightness-125"
          />
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 text-on-inverse hover:text-on-inverse rounded-lg bg-inverse-raised border border-inverse-line"
          aria-label="Toggle menu"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar for Desktop & Mobile Slide-out */}
      <aside
        className={`${
          isMobileMenuOpen ? 'block' : 'hidden'
        } md:flex print:hidden w-full md:w-64 bg-inverse text-on-inverse flex-col justify-between shrink-0 border-r border-inverse-line z-30 md:sticky md:top-0 md:h-screen`}
      >
        <div className="overflow-y-auto">
          {/* Brand header */}
          <div className="p-6 border-b border-inverse-line hidden md:block">
            <div className="relative w-36 h-10">
              <Image
                src="/images/ishara-logo.png"
                alt="Ishara Backoffice"
                fill
                loading="eager"
                sizes="144px"
                className="object-contain brightness-125"
              />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-inverse-accent block mt-2">
              Merchant Admin Portal
            </span>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-brand text-on-primary shadow-sm'
                      : 'text-inverse-muted hover:text-on-inverse hover:bg-inverse-raised'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-inverse-line space-y-2 shrink-0">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs text-inverse-muted hover:text-on-inverse hover:bg-inverse-raised transition-all"
          >
            <span className="flex items-center gap-2">
              <Store className="w-4 h-4 text-secondary" />
              <span>View Live Store</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:text-on-inverse hover:bg-rose-950/40 transition-all text-left cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 overflow-y-auto print:p-0 print:overflow-visible">
        {children}
      </main>
    </div>
  );
}
