'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { User, Package, LogOut, Save, CheckCircle2, AlertCircle, ShoppingBag } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';

interface AccountOrder {
  orderNumber: string;
  status: string;
  totalAmount: number;
  items: { title: string; variantName?: string; quantity: number; price: number }[];
  courier?: { provider?: string; trackingCode?: string };
  createdAt: string;
}

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800',
  shipped: 'bg-blue-100 text-blue-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-50 text-red-700',
  returned: 'bg-subtle text-muted',
};

export default function AccountPage() {
  const router = useRouter();
  const { customer, isLoading, setCustomer, logout } = useCustomer();

  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  const [name, setName] = useState<string | null>(null);
  const [defaultAddress, setDefaultAddress] = useState<string | null>(null);
  const [defaultDeliveryZone, setDefaultDeliveryZone] = useState<'inside_dhaka' | 'outside_dhaka' | null>(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const displayName = name ?? customer?.name ?? '';
  const displayAddress = defaultAddress ?? customer?.defaultAddress ?? '';
  const displayZone = defaultDeliveryZone ?? customer?.defaultDeliveryZone ?? 'inside_dhaka';

  useEffect(() => {
    if (!isLoading && !customer) {
      router.replace('/login');
    }
  }, [isLoading, customer, router]);

  useEffect(() => {
    if (!customer) return;
    let active = true;
    fetch('/api/auth/orders', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customer]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage('');
    setSaveError('');
    setIsSaving(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: displayName.trim(),
          defaultAddress: displayAddress.trim(),
          defaultDeliveryZone: displayZone,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setSaveError(data.error || 'Could not update profile.');
      } else {
        setCustomer(data.customer);
        setSaveMessage('Profile & delivery details saved.');
      }
    } catch {
      setSaveError('Network error. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  if (isLoading || !customer) {
    return <div className="p-16 text-center text-sm text-muted">Loading your account...</div>;
  }

  const activeCount = orders.filter((o) =>
    ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)
  ).length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  return (
    <div className="max-w-5xl mx-auto px-4 pt-12 pb-16 sm:pt-16 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Hello, {customer.name}
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            {customer.email} · {customer.phone}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/shop"
            className="px-4 py-2 rounded-xl bg-subtle border border-line text-xs font-bold text-ink hover:bg-page inline-flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl border border-line bg-surface text-xs font-bold text-muted hover:text-red-600 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-surface rounded-2xl border border-line p-4 text-center">
          <p className="text-xl sm:text-2xl font-extrabold text-ink">{orders.length}</p>
          <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mt-0.5">Total Orders</p>
        </div>
        <div className="bg-surface rounded-2xl border border-line p-4 text-center">
          <p className="text-xl sm:text-2xl font-extrabold text-brand-ink">{activeCount}</p>
          <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mt-0.5">Active</p>
        </div>
        <div className="bg-surface rounded-2xl border border-line p-4 text-center">
          <p className="text-xl sm:text-2xl font-extrabold text-emerald-700">{deliveredCount}</p>
          <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mt-0.5">Delivered</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Saved Profile & Address */}
        <section className="lg:col-span-5 bg-surface rounded-3xl border border-line p-6 shadow-xs space-y-4 h-fit">
          <div className="flex items-center gap-2 pb-2 border-b border-line">
            <User className="w-4 h-4 text-brand-ink" />
            <h2 className="text-base font-bold text-ink">Saved Details</h2>
          </div>

          {saveMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveMessage}</span>
            </div>
          )}
          {saveError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1">Full Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1">Phone Number</label>
              <input
                type="tel"
                value={customer.phone}
                disabled
                readOnly
                className="w-full px-3.5 py-2.5 bg-page border border-line rounded-xl text-sm text-muted cursor-not-allowed"
              />
              <span className="text-[11px] text-muted mt-1 block">
                Locked for account security. Contact support to change your phone or email.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1">Default Delivery Area</label>
              <select
                value={displayZone}
                onChange={(e) => setDefaultDeliveryZone(e.target.value as 'inside_dhaka' | 'outside_dhaka')}
                className="w-full px-3.5 py-2.5 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
              >
                <option value="inside_dhaka">Inside Dhaka</option>
                <option value="outside_dhaka">Outside Dhaka</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1">Default Delivery Address</label>
              <textarea
                rows={3}
                value={displayAddress}
                onChange={(e) => setDefaultAddress(e.target.value)}
                placeholder="House, Road, Area, Thana/City"
                className="w-full px-3.5 py-2.5 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-on-primary text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Details'}</span>
            </button>
          </form>
        </section>

        {/* Order History */}
        <section className="lg:col-span-7 bg-surface rounded-3xl border border-line p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-line">
            <Package className="w-4 h-4 text-brand-ink" />
            <h2 className="text-base font-bold text-ink">Order History</h2>
          </div>

          {ordersLoading ? (
            <p className="text-xs text-muted py-8 text-center">Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-semibold text-ink">No orders yet</p>
              <p className="text-xs text-muted">When you place an order, it will appear here.</p>
              <Link
                href="/shop"
                className="inline-block px-4 py-2 rounded-xl bg-brand text-on-primary text-xs font-bold"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div
                  key={order.orderNumber}
                  className="p-4 rounded-2xl bg-subtle border border-line space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-ink font-mono">#{order.orderNumber}</p>
                      <p className="text-[11px] text-muted">
                        {new Date(order.createdAt).toLocaleDateString('en-GB')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          STATUS_STYLE[order.status] || 'bg-page text-ink'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-sm font-extrabold text-brand-ink">
                        ৳{order.totalAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-muted space-y-0.5">
                    {order.items.map((item, idx) => (
                      <p key={idx}>
                        {item.title}
                        {item.variantName ? ` (${item.variantName})` : ''} × {item.quantity}
                      </p>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {order.courier?.trackingCode ? (
                      <p className="text-[11px] text-ink">
                        Courier: <strong>{order.courier.provider}</strong> · Tracking:{' '}
                        <code className="font-mono">{order.courier.trackingCode}</code>
                      </p>
                    ) : (
                      <span />
                    )}
                    <Link
                      href={`/track-order?order=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(customer.phone)}`}
                      className="text-xs font-bold text-brand-ink hover:underline"
                    >
                      Track Order →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
