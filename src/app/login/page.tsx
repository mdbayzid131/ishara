'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, AlertCircle, ArrowRight } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';
import OtpVerifyCard from '@/components/auth/OtpVerifyCard';

export default function LoginPage() {
  const router = useRouter();
  const { setCustomer } = useCustomer();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await res.json();
      if (data.requiresVerification && data.email) {
        setVerifyEmail(data.email);
        setIsSubmitting(false);
        return;
      }
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not log in. Please check your details.');
        setIsSubmitting(false);
        return;
      }
      setCustomer(data.customer);
      router.push('/account');
    } catch {
      setError('Network error. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (verifyEmail) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
        <OtpVerifyCard
          email={verifyEmail}
          onVerified={(verifiedCustomer) => {
            setCustomer(verifiedCustomer);
            router.push('/account');
          }}
          onBack={() => setVerifyEmail(null)}
        />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-surface rounded-3xl border border-line p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold text-ink tracking-tight">Welcome back</h1>
          <p className="text-xs text-muted">
            Sign in with your email or phone number to view orders and saved delivery details.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-identifier" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Email or Phone Number
            </label>
            <input
              id="login-identifier"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="name@example.com or 01711223344"
              className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-6 bg-brand hover:bg-brand-hover text-on-primary font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-line text-center space-y-2 text-xs text-muted">
          <p>
            New to Ishara?{' '}
            <Link href="/register" className="font-bold text-brand-ink hover:underline">
              Create an account
            </Link>
          </p>
          <p>
            <Link href="/track-order" className="inline-flex items-center gap-1 hover:text-ink">
              Or track a guest order <ArrowRight className="w-3 h-3" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
