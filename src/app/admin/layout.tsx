import React, { Suspense } from 'react';
import AdminShell from '@/components/admin/AdminShell';

// Admin backoffice routes gate rendering on a client-side session check,
// so opt /admin/* out of Next.js 16 instant-navigation static shell validation.
export const instant = false;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
