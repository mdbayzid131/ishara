import React, { Suspense } from 'react';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import AdminShell from '@/components/admin/AdminShell';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';

export const instant = false;

async function AdminLayoutGate({ children }: { children: React.ReactNode }) {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const admin = token ? verifyAdminToken(token) : null;

  return <AdminShell initialAuthenticated={Boolean(admin)}>{children}</AdminShell>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminLayoutGate>{children}</AdminLayoutGate>
    </Suspense>
  );
}
