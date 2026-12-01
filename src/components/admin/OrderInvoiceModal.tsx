'use client';

import React from 'react';
import Image from 'next/image';
import { X, Printer, Phone, MapPin, Calendar, CheckSquare } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { ORDER_STATUS_META } from '@/lib/order-status';
import type { OrderStatus } from '@/models/Order';

interface InvoiceOrderItem {
  title: string;
  variantName?: string;
  variantSku?: string;
  price: number;
  quantity: number;
  subtotal: number;
}

interface InvoiceOrder {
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
  items: InvoiceOrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  totalAmount: number;
  courier?: {
    provider?: string;
    trackingCode?: string;
  };
}

interface OrderInvoiceModalProps {
  order: InvoiceOrder | null;
  onClose: () => void;
}

export default function OrderInvoiceModal({ order, onClose }: OrderInvoiceModalProps) {
  const { settings } = useStore();
  if (!order) return null;

  const statusMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
  const courierLabel = order.courier?.trackingCode
    ? order.courier.provider && order.courier.provider !== 'Manual'
      ? order.courier.provider
      : 'Manual / In-House Delivery'
    : order.courier?.provider && order.courier.provider !== 'Manual'
    ? order.courier.provider
    : 'Not Assigned Yet';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4 print:static print:inset-auto print:bg-transparent print:backdrop-blur-none print:p-0 print:block">
      {/* Container */}
      <div className="bg-surface w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden border border-line flex flex-col max-h-[92vh] print:max-w-none print:w-full print:max-h-none print:rounded-none print:shadow-none print:border-0 print:overflow-visible print:block">
        {/* Modal Controls Header (Hidden in Print) */}
        <div className="p-4 bg-page border-b border-line flex items-center justify-between print:hidden">
          <span className="text-xs font-bold text-brand-ink uppercase tracking-wider">
            Order Invoice & Packing Slip
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-brand hover:bg-brand-hover text-on-primary text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Invoice / Slip</span>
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

        {/* Printable Area */}
        <div id="printable-invoice" className="p-8 sm:p-10 overflow-y-auto space-y-8 text-ink bg-surface print:p-0 print:overflow-visible print:space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-line pb-6 gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <Image
                  src="/images/ishara-emblem.png"
                  alt=""
                  width={34}
                  height={34}
                  loading="eager"
                  className="w-8 h-8 object-contain shrink-0"
                />
                <Image
                  src="/images/ishara-wordmark.png"
                  alt={settings.storeName || 'Ishara Luxury'}
                  width={130}
                  height={31}
                  loading="eager"
                  className="h-7 w-auto object-contain"
                />
              </div>
              <p className="text-[11px] text-muted">
                {settings.storeName || 'Ishara'} — Refined Luxury & Handcrafted Accessories
              </p>
              <p className="text-[11px] text-muted mt-0.5">
                Dhaka, Bangladesh | {settings.phone}
                {settings.supportEmail ? ` | ${settings.supportEmail}` : ''}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <div className="flex items-center sm:justify-end gap-2">
                <span className="text-xs uppercase font-extrabold text-brand-ink tracking-widest">
                  {order.paymentMethod === 'COD' ? 'Cash on Delivery Invoice' : 'Order Invoice'}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${statusMeta.badgeClass}`}>
                  {statusMeta.label}
                </span>
              </div>
              <p className="text-xl sm:text-2xl font-black text-ink tracking-tight mt-0.5">
                {order.orderNumber}
              </p>
              <div className="flex items-center sm:justify-end gap-1.5 text-xs text-muted mt-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
            </div>
          </div>

          {/* Customer & Shipping Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-page p-5 rounded-2xl border border-line">
            <div className="space-y-1.5 text-xs">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink block">
                Ship To Customer
              </span>
              <p className="font-extrabold text-sm text-ink">{order.customer.name}</p>
              <p className="flex items-center gap-1.5 text-muted font-semibold">
                <Phone className="w-3.5 h-3.5 text-brand-ink" /> {order.customer.phone}
              </p>
              <p className="flex items-start gap-1.5 text-muted leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-brand-ink shrink-0 mt-0.5" />
                <span>{order.customer.address}</span>
              </p>
              {order.customer.notes && (
                <p className="text-[11px] text-muted italic pt-1">
                  Note: &quot;{order.customer.notes}&quot;
                </p>
              )}
            </div>

            <div className="space-y-1.5 text-xs sm:border-l sm:border-line sm:pl-6">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink block">
                Fulfillment Logistics
              </span>
              <p className="text-muted">
                <strong className="text-ink">Delivery Zone:</strong>{' '}
                {order.customer.deliveryZoneName || order.customer.deliveryZone || 'Inside Dhaka'}
              </p>
              <p className="text-muted">
                <strong className="text-ink">Payment Mode:</strong>{' '}
                {order.paymentMethod === 'COD' ? 'Cash on Delivery (COD)' : order.paymentMethod}
              </p>
              <p className="text-muted">
                <strong className="text-ink">Courier Assigned:</strong>{' '}
                {courierLabel}
              </p>
              {order.courier?.trackingCode && (
                <p className="text-muted">
                  <strong className="text-ink">Tracking Ref:</strong>{' '}
                  <span className="font-mono font-bold text-brand-ink">{order.courier.trackingCode}</span>
                </p>
              )}
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-line rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-page text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="py-3 px-4 font-semibold w-12 text-center">#</th>
                  <th className="py-3 px-4 font-semibold">Product Description</th>
                  <th className="py-3 px-4 font-semibold">SKU</th>
                  <th className="py-3 px-4 font-semibold text-right">Unit Price</th>
                  <th className="py-3 px-4 font-semibold text-center w-16">Qty</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-ink">
                {order.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-page/40">
                    <td className="py-3.5 px-4 text-center text-muted">{idx + 1}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold block">{item.title}</span>
                      {item.variantName && (
                        <span className="text-[11px] text-brand-ink block font-medium">
                          Option: {item.variantName}
                        </span>
                      )}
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

          {/* Totals & Notes Section */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pt-2">
            <div className="space-y-2 text-xs text-muted max-w-sm">
              <div className="flex items-center gap-1.5 text-ink font-bold">
                <CheckSquare className="w-4 h-4 text-emerald-600" />
                <span>Doorstep Inspection Permitted</span>
              </div>
              <p className="text-[11px] text-muted leading-relaxed">
                Customer is requested to inspect package seal and outer condition upon receipt before paying the courier representative.
              </p>
              <p className="text-[11px] font-semibold text-brand-ink pt-2">
                Thank you for shopping with {settings.storeName || 'Ishara'}.
              </p>
            </div>

            <div className="w-full sm:w-72 bg-page p-4 rounded-2xl border border-line space-y-2 text-xs">
              <div className="flex justify-between text-muted">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-ink">৳{order.subtotal.toLocaleString()}</span>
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
                  <span>-৳{order.discount.toLocaleString()}</span>
                </div>
              )}
              <div className="pt-2 border-t border-line flex justify-between text-sm font-black text-ink">
                <span>Total Due (COD):</span>
                <span className="text-base text-brand-ink">৳{order.totalAmount.toLocaleString()} BDT</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
