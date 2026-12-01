'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, AlertCircle } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || 'Failed to authenticate');
        setIsLoading(false);
        return;
      }

      // Successful login -> route to /admin
      router.push('/admin');
    } catch (err) {
      console.error(err);
      setErrorMessage('Network error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-inverse flex items-center justify-center p-4">
      {/* Decorative Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-brand/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-secondary/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-inverse-raised border border-inverse-line rounded-3xl p-8 sm:p-10 shadow-2xl relative z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="flex items-center justify-center gap-3">
            <div className="bg-page p-1 rounded-full shrink-0">
              <Image
                src="/images/ishara-emblem.png"
                alt=""
                width={42}
                height={42}
                priority
                className="w-10 h-10 object-contain"
              />
            </div>
            <Image
              src="/images/ishara-wordmark-light.png"
              alt="Ishara Brand"
              width={140}
              height={34}
              priority
              className="h-8 w-auto object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold text-on-inverse">Staff Backoffice Access</h1>
            <p className="text-xs text-inverse-muted mt-0.5">
              Secure administrative gateway for Ishara operations
            </p>
          </div>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-800 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-inverse uppercase tracking-wider mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-inverse border border-inverse-line rounded-xl text-sm text-on-inverse focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                placeholder="admin@ishara.com.bd"
              />
              <Mail className="w-4 h-4 text-inverse-muted absolute left-3.5 top-3.5" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-inverse uppercase tracking-wider mb-1.5">
              Secret Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-3 bg-inverse border border-inverse-line rounded-xl text-sm text-on-inverse focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                placeholder="••••••••••••"
              />
              <Lock className="w-4 h-4 text-inverse-muted absolute left-3.5 top-3.5" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1 text-inverse-muted hover:text-on-inverse absolute right-3 top-2.5"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 px-4 bg-brand hover:bg-brand-hover disabled:opacity-50 text-on-primary font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 mt-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isLoading ? 'Verifying Credentials...' : 'Sign In to Dashboard'}</span>
          </button>
        </form>

        <div className="text-center pt-2">
          <Link
            href="/"
            className="text-xs text-inverse-muted hover:text-on-inverse transition-colors underline"
          >
            ← Back to Public Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
