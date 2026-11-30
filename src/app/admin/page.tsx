import AdminDashboardClient from '@/components/admin/AdminDashboardClient';

// Opt /admin out of Next.js 16 instant-navigation validation because backoffice
// access is gated on the admin session check in AdminShell.
export const instant = false;

export default function AdminDashboardPage() {
  return <AdminDashboardClient />;
}
