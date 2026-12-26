'use client';

import React, { useState, useEffect } from 'react';
import { Save, CheckCircle2, AlertCircle, RefreshCw, KeyRound } from 'lucide-react';

export default function AdminSettingsPage() {
  const [storeName, setStoreName] = useState('Ishara Lifestyle');
  const [phone, setPhone] = useState('+880 1893-032348');
  const [supportEmail, setSupportEmail] = useState('shoppingishara@gmail.com');
  const [insideDhakaFee, setInsideDhakaFee] = useState(70);
  const [outsideDhakaFee, setOutsideDhakaFee] = useState(130);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(3000);
  const [metaPixelId, setMetaPixelId] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPw, setIsChangingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetch('/api/admin/settings')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Could not load store settings.'))))
      .then((data) => {
        if (data?.success && data.settings && isMounted) {
          const s = data.settings;
          if (s.storeName) setStoreName(s.storeName);
          if (s.phone) setPhone(s.phone);
          if (s.supportEmail) setSupportEmail(s.supportEmail);
          if (typeof s.insideDhakaFee === 'number') setInsideDhakaFee(s.insideDhakaFee);
          if (typeof s.outsideDhakaFee === 'number') setOutsideDhakaFee(s.outsideDhakaFee);
          if (typeof s.freeShippingThreshold === 'number')
            setFreeShippingThreshold(s.freeShippingThreshold);
          if (s.metaPixelId !== undefined) setMetaPixelId(s.metaPixelId);
        }
      })
      .catch((err) => {
        console.error('Failed to load settings:', err);
        if (isMounted) {
          setStatusMsg({
            type: 'error',
            text: 'Could not load current settings from the database. Showing defaults.',
          });
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.length < 12) {
      setPwMsg({ type: 'error', text: 'New password must be at least 12 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setIsChangingPw(true);
    try {
      const res = await fetch('/api/admin/auth/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setPwMsg({ type: 'error', text: data.error || 'Failed to change password.' });
      } else {
        setPwMsg({ type: 'success', text: 'Admin password updated successfully!' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch {
      setPwMsg({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setIsChangingPw(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setStatusMsg(null);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeName: storeName.trim(),
          phone: phone.trim(),
          supportEmail: supportEmail.trim(),
          insideDhakaFee: Number(insideDhakaFee),
          outsideDhakaFee: Number(outsideDhakaFee),
          freeShippingThreshold: Number(freeShippingThreshold),
          metaPixelId: metaPixelId.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        const msg =
          typeof data.error === 'string'
            ? data.error
            : 'Invalid settings. Check email format and ensure Meta Pixel ID is numeric (5-25 digits) or blank.';
        throw new Error(msg);
      }

      setStatusMsg({ type: 'success', text: 'Store settings saved successfully!' });
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (err: unknown) {
      console.error(err);
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error saving settings.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
          Store & Delivery Settings
        </h1>
        <p className="text-xs sm:text-sm text-muted mt-0.5">
          Configure delivery rates for Bangladesh zones, store support contacts, and marketing tracking.
        </p>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Delivery Fees Card */}
        <div className="bg-surface p-6 sm:p-8 rounded-3xl border border-line shadow-xs space-y-5">
          <div className="pb-3 border-b border-line">
            <h2 className="text-base font-bold text-ink">
              Cash on Delivery (COD) Zone Rates
            </h2>
            <p className="text-xs text-muted">These fees are applied automatically during guest checkout.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                Inside Dhaka Delivery Fee (BDT)
              </label>
              <input
                type="number"
                min={0}
                required
                value={insideDhakaFee}
                onChange={(e) => setInsideDhakaFee(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm font-bold text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                Outside Dhaka Delivery Fee (BDT)
              </label>
              <input
                type="number"
                min={0}
                required
                value={outsideDhakaFee}
                onChange={(e) => setOutsideDhakaFee(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm font-bold text-ink focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Free Shipping Order Threshold (BDT)
            </label>
            <input
              type="number"
              min={0}
              required
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(Number(e.target.value))}
              className="w-full sm:w-1/2 px-4 py-2.5 bg-page border border-line rounded-xl text-sm font-bold text-ink focus:outline-none focus:border-brand"
            />
            <span className="text-[11px] text-muted mt-1 block">
              Cart subtotal required for zero delivery charge inside Dhaka.
            </span>
          </div>
        </div>

        {/* Store Profile */}
        <div className="bg-surface p-6 sm:p-8 rounded-3xl border border-line shadow-xs space-y-5">
          <div className="pb-3 border-b border-line">
            <h2 className="text-base font-bold text-ink">Store Support Details</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                Store Name
              </label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                Customer Support / WhatsApp Phone
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                Support Email
              </label>
              <input
                type="email"
                required
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        {/* Marketing & Meta Pixel */}
        <div className="bg-surface p-6 sm:p-8 rounded-3xl border border-line shadow-xs space-y-5">
          <div className="pb-3 border-b border-line">
            <h2 className="text-base font-bold text-ink">Meta Pixel & Ads Tracking</h2>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Meta Pixel ID
            </label>
            <input
              type="text"
              placeholder="e.g. 1234567890123456"
              value={metaPixelId}
              onChange={(e) => setMetaPixelId(e.target.value)}
              className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm font-mono text-ink focus:outline-none focus:border-brand"
            />
            <span className="text-[11px] text-muted mt-1 block">
              Leave blank if not running ads yet. When provided, standard browser tracking events will activate.
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving || isLoading}
          className="px-6 py-3 bg-brand hover:bg-brand-hover disabled:opacity-50 text-on-primary text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer"
        >
          {isSaving ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{isSaving ? 'Saving Settings...' : 'Save Settings to Database'}</span>
        </button>
      </form>

      {/* Admin Security / Password Change */}
      <form
        onSubmit={handleChangePassword}
        className="bg-surface p-6 sm:p-8 rounded-3xl border border-line shadow-xs space-y-5 mt-8"
      >
        <div className="pb-3 border-b border-line flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-brand-ink" />
          <h2 className="text-base font-bold text-ink">Change Admin Password</h2>
        </div>

        {pwMsg && (
          <div
            role="alert"
            className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              pwMsg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {pwMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{pwMsg.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              New Password (12+ chars)
            </label>
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-page border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isChangingPw}
          className="px-6 py-2.5 bg-subtle hover:bg-page border border-line text-ink text-xs font-bold rounded-xl transition-all cursor-pointer disabled:opacity-50"
        >
          {isChangingPw ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
