import type { OrderStatus } from '@/types';

const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'returned', 'cancelled'],
  delivered: ['returned'],
  cancelled: [],
  returned: [],
};

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; detailLabel: string; badgeClass: string }
> = {
  pending: {
    label: 'Pending',
    detailLabel: 'Pending (Awaiting Verification)',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  confirmed: {
    label: 'Confirmed',
    detailLabel: 'Confirmed (Verified with Customer)',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  processing: {
    label: 'Processing',
    detailLabel: 'Processing & Packaging',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  shipped: {
    label: 'Shipped',
    detailLabel: 'Shipped (Handed to Courier)',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  delivered: {
    label: 'Delivered',
    detailLabel: 'Delivered (Payment Collected)',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  cancelled: {
    label: 'Cancelled',
    detailLabel: 'Cancelled',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
  },
  returned: {
    label: 'Returned',
    detailLabel: 'Returned',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
};

export function getNextOrderStatuses(from: OrderStatus): OrderStatus[] {
  return transitions[from] || [];
}

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return from === to || transitions[from].includes(to);
}
