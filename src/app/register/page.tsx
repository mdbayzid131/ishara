'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, AlertCircle } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';
import OtpVerifyCard from '@/components/auth/OtpVerifyCard';

export default function RegisterPage() {
  const router = useRouter();
  const { setCustomer } = useCustomer();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');
  const [defaultDeliveryZone, setDefaultDeliveryZone] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          defaultAddress: defaultAddress.trim(),
          defaultDeliveryZone,
        }),
      });
      const data = await res.json();
      if (data.requiresVerification && data.email) {
        setVerifyEmail(data.email);
        setIsSubmitting(false);
        return;
      }
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not create account.');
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
          <h1 className="text-2xl font-bold text-ink tracking-tight">Create your account</h1>
          <p className="text-xs text-muted">
            Save your delivery address, track orders effortlessly, and check out faster.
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
            <label htmlFor="reg-name" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Full Name <span className="text-brand-ink">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ayesha Rahman"
              className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Email Address <span className="text-brand-ink">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Phone Number (BD) <span className="text-brand-ink">*</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01711223344"
              className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Password <span className="text-brand-ink">*</span>
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface"
            />
          </div>

          <div>
            <label htmlFor="reg-zone" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Default Delivery Area
            </label>
            <select
              id="reg-zone"
              value={defaultDeliveryZone}
              onChange={(e) => setDefaultDeliveryZone(e.target.value as 'inside_dhaka' | 'outside_dhaka')}
              className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface"
            >
              <option value="inside_dhaka">Inside Dhaka</option>
              <option value="outside_dhaka">Outside Dhaka</option>
            </select>
          </div>

          <div>
            <label htmlFor="reg-address" className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
              Saved Delivery Address (Optional)
            </label>
            <textarea
              id="reg-address"
              rows={2}
              value={defaultAddress}
              onChange={(e) => setDefaultAddress(e.target.value)}
              placeholder="House, Road, Area, Thana/City"
              className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-sm text-ink focus:outline-none focus:border-brand focus:bg-surface resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-6 bg-brand hover:bg-brand-hover text-on-primary font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-line text-center text-xs text-muted">
          Already have an account?{' '}
          <Link href="/login" className="font-bold text-brand-ink hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
