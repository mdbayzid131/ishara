'use client';

import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  Tag,
  Plus,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Copy,
  Trash2,
  RefreshCw,
  X,
} from 'lucide-react';

interface PromoCodeItem {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minSpend: number;
  status: 'active' | 'paused';
  usageCount: number;
}

export default function AdminCampaignsPage() {
  const [promos, setPromos] = useState<PromoCodeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // New promo form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [minSpend, setMinSpend] = useState<number>(1500);
  const [isCreating, setIsCreating] = useState(false);
  const [modalError, setModalError] = useState('');

  // Delete confirmation modal state
  const [pendingDeletePromo, setPendingDeletePromo] = useState<PromoCodeItem | null>(null);
  const [isDeletingPromo, setIsDeletingPromo] = useState(false);

  // Announcement bar state
  const [announcementText, setAnnouncementText] = useState('');
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const [isAnnouncementSaved, setIsAnnouncementSaved] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const [promoRes, settingsRes] = await Promise.all([
        fetch('/api/admin/promos'),
        fetch('/api/admin/settings'),
      ]);
      const promoData = await promoRes.json();
      if (!promoRes.ok || !promoData.success) {
        throw new Error(promoData.error || 'Could not load promo codes.');
      }
      setPromos(promoData.promos || []);

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        if (settingsData?.success && settingsData.settings) {
          setAnnouncementText(settingsData.settings.announcementText || '');
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load campaign data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleCopy = (couponCode: string) => {
    navigator.clipboard.writeText(couponCode);
    setCopiedCode(couponCode);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setIsCreating(true);
    setModalError('');
    setErrorMsg('');

    try {
      const res = await fetch('/api/admin/promos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          discountValue: Number(discountValue),
          minSpend: Number(minSpend),
          status: 'active',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create promo code.');
      }
      setPromos((prev) => [data.promo, ...prev]);
      setIsModalOpen(false);
      setCode('');
      setDiscountValue(10);
      setMinSpend(1500);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to create promo code.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmDeletePromo = async () => {
    if (!pendingDeletePromo) return;
    setIsDeletingPromo(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/promos/${pendingDeletePromo.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete promo code.');
      }
      setPromos((prev) => prev.filter((p) => p.id !== pendingDeletePromo.id));
      setPendingDeletePromo(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete promo code.');
      setPendingDeletePromo(null);
    } finally {
      setIsDeletingPromo(false);
    }
  };

  const handleToggleStatus = async (promo: PromoCodeItem) => {
    const nextStatus = promo.status === 'active' ? 'paused' : 'active';
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/promos/${promo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update promo status.');
      }
      setPromos((prev) => prev.map((p) => (p.id === promo.id ? data.promo : p)));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update promo status.');
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingBanner(true);
    setErrorMsg('');
    setIsAnnouncementSaved(false);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          announcementText: announcementText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save announcement banner.');
      }
      setIsAnnouncementSaved(true);
      setTimeout(() => setIsAnnouncementSaved(false), 3000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update announcement banner.');
    } finally {
      setIsSavingBanner(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
            Marketing & Discount Campaigns
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Create real checkout coupon codes and manage the live storefront announcement banner.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            disabled={isLoading}
            className="px-3.5 py-2.5 bg-surface border border-line hover:bg-page text-ink text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-brand-ink' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => {
              setModalError('');
              setIsModalOpen(true);
            }}
            className="px-4 py-2.5 bg-brand hover:bg-brand-hover text-on-primary text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon Code</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Top Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-surface p-6 rounded-3xl border border-line shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-soft flex items-center justify-center text-brand-ink">
            <Tag className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
              Active Coupons
            </span>
            <p className="text-2xl font-black text-ink">
              {promos.filter((p) => p.status === 'active').length}
            </p>
          </div>
        </div>

        <div className="bg-surface p-6 rounded-3xl border border-line shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
              Total Redemptions
            </span>
            <p className="text-2xl font-black text-ink">
              {promos.reduce((sum, p) => sum + (p.usageCount || 0), 0)}
            </p>
          </div>
        </div>

        <div className="bg-surface p-6 rounded-3xl border border-line shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
              Total Promo Codes
            </span>
            <p className="text-2xl font-black text-ink">{promos.length}</p>
          </div>
        </div>
      </div>

      {/* Announcement Bar Customizer */}
      <div className="bg-surface p-6 sm:p-8 rounded-3xl border border-line shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div>
            <h2 className="text-base font-bold text-ink">
              Public Store Top Announcement Bar
            </h2>
            <p className="text-xs text-muted">
              Optional custom message shown in the top marquee bar. Leave blank to use the default service highlights.
            </p>
          </div>
        </div>

        {isAnnouncementSaved && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Announcement banner saved to database!</span>
          </div>
        )}

        <form onSubmit={handleSaveAnnouncement} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            placeholder="e.g. Eid Offer: Use code ISHARA10 for 10% off (supports English or বাংলা)"
            className="flex-1 px-4 py-2.5 bg-page border border-line rounded-xl text-xs text-ink focus:outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={isSavingBanner}
            className="px-6 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-50 text-on-primary text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
          >
            {isSavingBanner ? 'Saving...' : 'Save Banner to Store'}
          </button>
        </form>
      </div>

      {/* Coupons Table */}
      <div className="bg-surface rounded-3xl border border-line shadow-xs overflow-hidden">
        <div className="p-6 border-b border-line">
          <h2 className="text-base font-bold text-ink">Active & Paused Promo Codes</h2>
          <p className="text-xs text-muted">
            Customers can enter active codes directly on the checkout page.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-page text-muted font-bold uppercase tracking-wider border-b border-line">
              <tr>
                <th className="py-3.5 px-6">Coupon Code</th>
                <th className="py-3.5 px-6">Discount</th>
                <th className="py-3.5 px-6">Min Order</th>
                <th className="py-3.5 px-6">Redemptions</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {promos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted">
                    {isLoading ? 'Loading promo codes...' : 'No promo codes yet. Create one to offer discounts at checkout.'}
                  </td>
                </tr>
              ) : (
                promos.map((p) => (
                  <tr key={p.id} className="hover:bg-page/50">
                    <td className="py-4 px-6 font-mono font-bold text-sm text-ink flex items-center gap-2">
                      <span>{p.code}</span>
                      <button
                        onClick={() => handleCopy(p.code)}
                        className="p-1 text-muted hover:text-brand-ink cursor-pointer"
                        title="Copy code"
                      >
                        {copiedCode === p.code ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>
                    <td className="py-4 px-6 font-semibold text-brand-ink">
                      {p.discountType === 'percentage'
                        ? `${p.discountValue}% Off`
                        : `৳${p.discountValue} Off`}
                    </td>
                    <td className="py-4 px-6 font-medium text-muted">
                      ৳{(p.minSpend || 0).toLocaleString()}
                    </td>
                    <td className="py-4 px-6 font-bold text-ink">{p.usageCount || 0} times</td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          p.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleToggleStatus(p)}
                          className="px-2.5 py-1 border border-line rounded-lg text-[11px] font-semibold text-muted hover:bg-page cursor-pointer"
                        >
                          {p.status === 'active' ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          onClick={() => setPendingDeletePromo(p)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Delete promo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Coupon Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-line p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">New Promo Code</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-muted hover:text-ink rounded-xl transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCreatePromo} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                  placeholder="e.g. FLASH20"
                  className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm font-mono font-bold text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                    Discount Type
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                    className="w-full px-3 py-2.5 bg-page border border-line rounded-xl text-xs font-semibold text-ink"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (BDT)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                    Value *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={discountType === 'percentage' ? 100 : undefined}
                    required
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm font-bold text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                  Minimum Order Spend (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  value={minSpend}
                  onChange={(e) => setMinSpend(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm text-ink"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-muted border border-line rounded-xl hover:bg-page"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-6 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-50 text-on-primary text-xs font-bold rounded-xl shadow-md cursor-pointer"
                >
                  {isCreating ? 'Creating...' : 'Create Code'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Promo Confirmation Modal */}
      {pendingDeletePromo && (
        <div className="fixed inset-0 z-50 bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface w-full max-w-md rounded-3xl shadow-2xl border border-line overflow-hidden">
            <div className="p-5 bg-page border-b border-line flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-ink">Delete Promo Code</h3>
                  <p className="text-[11px] font-mono text-muted">{pendingDeletePromo.code}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeletingPromo}
                onClick={() => setPendingDeletePromo(null)}
                className="p-1.5 text-muted hover:text-ink rounded-xl transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-muted leading-relaxed">
                Are you sure you want to delete promo code{' '}
                <strong className="font-mono text-ink">{pendingDeletePromo.code}</strong>? Customers will no longer be able to apply it at checkout.
              </p>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isDeletingPromo}
                  onClick={() => setPendingDeletePromo(null)}
                  className="px-4 py-2 bg-page hover:bg-subtle border border-line text-ink text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingPromo}
                  onClick={handleConfirmDeletePromo}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-on-primary text-xs font-bold rounded-xl transition-colors shadow-xs"
                >
                  {isDeletingPromo ? 'Deleting...' : 'Delete Promo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
