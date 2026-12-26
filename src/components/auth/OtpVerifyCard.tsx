'use client';

import React, { useState } from 'react';
import { ShieldCheck, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import type { CustomerProfile } from '@/context/CustomerContext';

interface OtpVerifyCardProps {
  email: string;
  onVerified: (customer: CustomerProfile) => void;
  onBack?: () => void;
}

export default function OtpVerifyCard({ email, onVerified, onBack }: OtpVerifyCardProps) {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: cleanOtp }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not verify code.');
        setIsVerifying(false);
        return;
      }
      onVerified(data.customer);
    } catch {
      setError('Network error. Please try again.');
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    setIsResending(true);
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not resend code.');
      } else {
        setInfo('A new 6-digit verification code has been sent to your email.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="bg-surface rounded-3xl border border-line p-6 sm:p-8 shadow-xs space-y-6">
      <div className="space-y-2 text-center">
        <div className="w-12 h-12 rounded-full bg-brand-soft text-brand-ink mx-auto flex items-center justify-center">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-ink tracking-tight">Verify your email</h1>
        <p className="text-xs text-muted">
          We sent a 6-digit verification code to <strong className="text-ink">{email}</strong>.
          Check your inbox (and spam folder).
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {info && (
        <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{info}</span>
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label htmlFor="otp-code" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5 text-center">
            6-Digit Code
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className="w-full px-4 py-3.5 bg-subtle border border-line rounded-xl text-center text-2xl font-mono font-bold tracking-[0.5em] text-ink focus:outline-none focus:border-brand focus:bg-surface"
          />
        </div>

        <button
          type="submit"
          disabled={isVerifying || otp.length !== 6}
          className="w-full py-3.5 px-6 bg-brand hover:bg-brand-hover text-on-primary font-bold text-sm rounded-xl transition-all disabled:opacity-60"
        >
          {isVerifying ? 'Verifying...' : 'Verify & Continue'}
        </button>
      </form>

      <div className="flex flex-col items-center gap-2 pt-2 text-xs text-muted">
        <button
          type="button"
          onClick={handleResend}
          disabled={isResending}
          className="font-bold text-brand-ink hover:underline inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
          <span>{isResending ? 'Sending...' : 'Resend code'}</span>
        </button>
        {onBack && (
          <button type="button" onClick={onBack} className="hover:text-ink">
            Use a different email
          </button>
        )}
      </div>
    </div>
  );
}
