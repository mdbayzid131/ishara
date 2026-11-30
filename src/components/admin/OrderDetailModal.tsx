'use client';

import React, { useState } from 'react';
import Image from '@/components/product/ProductImage';
import {
  X,
  Printer,
  Truck,
  CheckCircle,
  Phone,
  MapPin,
  Save,
  AlertCircle,
  FileText,
  History,
} from 'lucide-react';
import type { OrderStatus } from '@/models/Order';
import {
  ORDER_STATUS_LIST,
  ORDER_STATUS_META,
  canTransitionOrder,
  getNextOrderStatuses,
} from '@/lib/order-status';

export interface AdminOrderDetailItem {
  productId: string;
  variantSku?: string;
  title: string;
  variantName?: string;
  price: number;
  quantity: number;
  subtotal: number;
  image?: string;
}

export interface AdminOrderDetail {
  _id?: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: string;
  promoCode?: string;
  customer: {
    name: string;
    phone: string;
    address: string;
    deliveryZoneName?: string;
    deliveryZone?: string;
    notes?: string;
  };
  items: AdminOrderDetailItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  totalAmount: number;
  courier?: {
    provider?: string;
    trackingCode?: string;
    consignmentId?: string;
    notes?: string;
  };
  timeline?: {
    status: string;
    timestamp: string;
    note: string;
    actor: string;
  }[];
}

interface OrderDetailModalProps {
  order: AdminOrderDetail | null;
  onClose: () => void;
  onOrderUpdated: (updatedOrder: AdminOrderDetail) => void;
  onOpenInvoice: (order: AdminOrderDetail) => void;
}

const COURIER_PROVIDERS = [
  'Steadfast Courier',
  'Pathao Courier',
  'RedX Logistics',
  'Paperfly Delivery',
  'Manual / In-House Delivery',
];

function normalizeCourierProvider(provider?: string, trackingCode?: string): string {
  if (!provider || (provider === 'Manual' && !trackingCode)) return '';
  if (provider === 'Manual') return 'Manual / In-House Delivery';
  return provider;
}

export default function OrderDetailModal({
  order,
  onClose,
  onOrderUpdated,
  onOpenInvoice,
}: OrderDetailModalProps) {
  const [currentStatus, setCurrentStatus] = useState<OrderStatus>(order?.status || 'pending');
  const [courierProvider, setCourierProvider] = useState(() =>
    normalizeCourierProvider(order?.courier?.provider, order?.courier?.trackingCode)
  );
  const [trackingCode, setTrackingCode] = useState(order?.courier?.trackingCode || '');
  const [adminNote, setAdminNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');

  if (!order) return null;

  const allowedNext = getNextOrderStatuses(order.status);
  const isTerminalStatus = allowedNext.length === 0;
  const initialProvider = normalizeCourierProvider(order.courier?.provider, order.courier?.trackingCode);
  const initialTracking = (order.courier?.trackingCode || '').trim();
  const hasChanges =
    currentStatus !== order.status ||
    courierProvider !== initialProvider ||
    trackingCode.trim() !== initialTracking ||
    adminNote.trim().length > 0;

  const latestEvent =
    order.timeline && order.timeline.length > 0
      ? order.timeline[order.timeline.length - 1]
      : null;

  const statusMeta = ORDER_STATUS_META[currentStatus] || ORDER_STATUS_META.pending;

  const handleSave = async () => {
    if (!hasChanges) return;
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError('');

    try {
      const payload: {
        status?: OrderStatus;
        courier?: { provider: string; trackingCode: string };
        adminNote?: string;
      } = {};

      if (currentStatus !== order.status) {
        payload.status = currentStatus;
      }
      if (courierProvider !== initialProvider || trackingCode.trim() !== initialTracking) {
        payload.courier = {
          provider: courierProvider,
          trackingCode: trackingCode.trim(),
        };
      }
      if (adminNote.trim()) {
        payload.adminNote = adminNote.trim();
      }

      const res = await fetch(`/api/admin/orders/${order.orderNumber}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setSaveError(data.error || 'Failed to update order');
        setIsSaving(false);
        return;
      }

      setSaveSuccess(true);
      setAdminNote('');
      setIsSaving(false);

      if (data.order) {
        setCurrentStatus(data.order.status || currentStatus);
        setCourierProvider(
          normalizeCourierProvider(data.order.courier?.provider, data.order.courier?.trackingCode)
        );
        setTrackingCode(data.order.courier?.trackingCode || '');
        onOrderUpdated(data.order);
      }
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      setSaveError('Network error while saving order updates');
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
      <div className="bg-surface w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden border border-line flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="p-5 bg-page border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-soft border border-brand-soft flex items-center justify-center text-brand-ink">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-ink">{order.orderNumber}</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </span>
              </div>
              <p className="text-[11px] text-muted">
                Placed on {new Date(order.createdAt).toLocaleString()} | Payment: {order.paymentMethod}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenInvoice(order)}
              className="px-3 py-2 bg-surface hover:bg-page border border-line text-ink text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-brand-ink" />
              <span className="hidden sm:inline">Print Slip</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-muted hover:text-ink hover:bg-surface rounded-xl transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-8">
          {/* Status & Courier Action Panel */}
          <div className="bg-page p-6 rounded-2xl border border-line space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-ink flex items-center gap-1.5">
                <Truck className="w-4 h-4" /> Fulfillment & Logistics Controls
              </span>
              {saveSuccess && (
                <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" /> Updated successfully!
                </span>
              )}
              {saveError && (
                <span className="text-xs text-rose-600 font-bold flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" /> {saveError}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Order Status */}
              <div>
                <label className="text-[11px] font-bold text-ink block mb-1">
                  Order Status
                </label>
                <select
                  value={currentStatus}
                  disabled={isTerminalStatus}
                  onChange={(e) => setCurrentStatus(e.target.value as OrderStatus)}
                  className="w-full bg-surface border border-line rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-brand disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {ORDER_STATUS_LIST.map((st) => (
                    <option key={st} value={st} disabled={!canTransitionOrder(order.status, st)}>
                      {ORDER_STATUS_META[st].detailLabel}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-muted mt-1">
                  {isTerminalStatus
                    ? `Final status (${ORDER_STATUS_META[order.status].label}) — stock restored; status locked.`
                    : `Allowed next steps: ${allowedNext.map((st) => ORDER_STATUS_META[st].label).join(', ')}`}
                </p>
              </div>

              {/* Courier Provider */}
              <div>
                <label className="text-[11px] font-bold text-ink block mb-1">
                  Courier Partner
                </label>
                <select
                  value={courierProvider}
                  onChange={(e) => setCourierProvider(e.target.value)}
                  className="w-full bg-surface border border-line rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-brand"
                >
                  <option value="">Not Assigned Yet</option>
                  {COURIER_PROVIDERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Courier Tracking Code */}
              <div>
                <label className="text-[11px] font-bold text-ink block mb-1">
                  Tracking Code / Consignment Ref
                </label>
                <input
                  type="text"
                  placeholder="e.g. STDF-192837 or PTH-8821"
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  className="w-full bg-surface border border-line rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            {currentStatus !== order.status && (currentStatus === 'cancelled' || currentStatus === 'returned') && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Saving as <strong>{ORDER_STATUS_META[currentStatus].label}</strong> will automatically return item stock to inventory and lock further status changes.
                </span>
              </div>
            )}

            {/* Admin Internal Note */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-ink block">
                Internal Team Note (Optional — Admin Only)
              </label>
              <input
                type="text"
                placeholder="e.g. Called customer on WhatsApp; verified address for 3 PM delivery."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="w-full bg-surface border border-line rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand"
              />
              {latestEvent && (
                <div className="flex items-start justify-between gap-3 bg-surface border border-line rounded-xl px-3 py-2 text-[11px]">
                  <div className="flex items-start gap-2 min-w-0">
                    <History className="w-3.5 h-3.5 text-brand-ink shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-bold text-ink">Latest update ({latestEvent.actor}): </span>
                      <span className="text-muted break-words">{latestEvent.note}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-muted shrink-0">
                    {new Date(latestEvent.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-muted">
                Saved notes stay private inside Order History below (never shown to customers).
              </span>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || !hasChanges}
                className="px-5 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-50 text-on-primary text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving Changes...' : 'Save Updates'}</span>
              </button>
            </div>
          </div>

          {/* Customer & Address Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-surface p-5 rounded-2xl border border-line space-y-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink block">
                Customer Details
              </span>
              <p className="font-extrabold text-sm text-ink">{order.customer.name}</p>
              <p className="flex items-center gap-1.5 text-xs text-muted font-semibold">
                <Phone className="w-3.5 h-3.5 text-brand-ink" /> {order.customer.phone}
              </p>
              <p className="flex items-start gap-1.5 text-xs text-muted leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-brand-ink shrink-0 mt-0.5" />
                <span>{order.customer.address}</span>
              </p>
              {order.customer.notes && (
                <p className="text-xs text-muted italic pt-1 bg-page p-2 rounded-lg">
                  Customer Note: &quot;{order.customer.notes}&quot;
                </p>
              )}
            </div>

            <div className="bg-surface p-5 rounded-2xl border border-line space-y-2 text-xs">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink block">
                Financial Summary (COD)
              </span>
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-muted">
                  <span>Items Subtotal:</span>
                  <span className="font-semibold text-ink">৳{order.subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Delivery Zone:</span>
                  <span className="font-semibold text-ink">
                    {order.customer.deliveryZoneName || order.customer.deliveryZone || 'Inside Dhaka'}
                  </span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Delivery Charge:</span>
                  <span className="font-semibold text-ink">
                    {order.deliveryFee === 0 ? 'FREE' : `৳${order.deliveryFee.toLocaleString()}`}
                  </span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount{order.promoCode ? ` (${order.promoCode})` : ''}:</span>
                    <span className="font-semibold">-৳{order.discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-line flex justify-between text-sm font-extrabold text-ink">
                  <span>Total Due at Doorstep:</span>
                  <span className="text-brand-ink">৳{order.totalAmount.toLocaleString()} BDT</span>
                </div>
              </div>
            </div>
          </div>

          {/* Ordered Items Table */}
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-ink block">
              Ordered Products ({order.items.length})
            </span>
            <div className="border border-line rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-page text-muted uppercase tracking-wider border-b border-line">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Item</th>
                    <th className="py-3 px-4 font-semibold">SKU</th>
                    <th className="py-3 px-4 font-semibold text-right">Price</th>
                    <th className="py-3 px-4 font-semibold text-center">Qty</th>
                    <th className="py-3 px-4 font-semibold text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-ink">
                  {order.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-page/40">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {item.image && (
                            <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-page shrink-0 border border-line">
                              <Image src={item.image} alt="" fill sizes="40px" className="object-cover" />
                            </div>
                          )}
                          <div>
                            <span className="font-bold block">{item.title}</span>
                            {item.variantName && (
                              <span className="text-[11px] text-brand-ink block">
                                Option: {item.variantName}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-muted">
                        {item.variantSku || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        ৳{item.price.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold">{item.quantity}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-brand-ink">
                        ৳{(item.price * item.quantity).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Timeline */}
          {order.timeline && order.timeline.length > 0 && (
            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold uppercase tracking-wider text-ink block">
                Order History & Notes ({order.timeline.length})
              </span>
              <div className="bg-page p-4 rounded-2xl border border-line space-y-3">
                {[...order.timeline].reverse().map((event, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-xs">
                    <div className="w-2 h-2 rounded-full bg-brand mt-1.5 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-[11px] text-muted gap-2">
                        <span className="font-bold text-ink uppercase">
                          {event.status} · {event.actor}
                        </span>
                        <span>{new Date(event.timestamp).toLocaleString('en-GB')}</span>
                      </div>
                      <p className="text-ink mt-0.5">{event.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
