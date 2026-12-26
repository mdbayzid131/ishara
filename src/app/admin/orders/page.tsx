'use client';

import React, { useState } from 'react';
import Image from '@/components/product/ProductImage';
import { useAdminList } from '@/lib/use-admin-list';
import ListPagination from '@/components/admin/ListPagination';
import {
  Search,
  Printer,
  Eye,
  RefreshCw,
  Package,
  Download,
  ArrowRight,
  AlertTriangle,
  X,
} from 'lucide-react';
import OrderDetailModal, { AdminOrderDetail } from '@/components/admin/OrderDetailModal';
import OrderInvoiceModal from '@/components/admin/OrderInvoiceModal';
import { OrderStatus } from '@/models/Order';
import {
  ORDER_STATUS_LIST,
  ORDER_STATUS_META,
  canTransitionOrder,
  getNextOrderStatuses,
} from '@/lib/order-status';

export default function AdminOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderDetail | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderDetail | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    order: AdminOrderDetail;
    nextStatus: OrderStatus;
  } | null>(null);
  const [statusNote, setStatusNote] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [modalError, setModalError] = useState('');
  const [actionError, setActionError] = useState('');

  const [page, setPage] = useState(1);
  const listQuery = new URLSearchParams({ limit: '25', page: String(page), q: searchQuery, status: statusFilter });
  const { data, isLoading, error: listError, refresh: fetchOrders } = useAdminList<{ orders: AdminOrderDetail[]; total: number; page: number; totalPages: number }>('/api/orders?' + listQuery.toString());
  const orders = listError ? [] : data?.orders || [];

  const handleRequestStatusChange = (order: AdminOrderDetail, newStatus: OrderStatus) => {
    if (newStatus === order.status || !canTransitionOrder(order.status, newStatus)) return;
    setActionError('');
    setModalError('');
    setStatusNote('');
    setPendingStatusChange({ order, nextStatus: newStatus });
  };

  const handleConfirmStatusChange = async () => {
    if (!pendingStatusChange) return;
    setIsUpdatingStatus(true);
    setModalError('');
    setActionError('');
    try {
      const res = await fetch(`/api/admin/orders/${pendingStatusChange.order.orderNumber}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: pendingStatusChange.nextStatus,
          adminNote: statusNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update this order.');
      setPendingStatusChange(null);
      setStatusNote('');
      fetchOrders();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update this order.';
      setModalError(msg);
      setActionError(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleOrderUpdated = (updated: AdminOrderDetail) => {
    fetchOrders();
    if (selectedOrder?.orderNumber === updated.orderNumber) {
      setSelectedOrder(updated);
    }
  };

  const filteredOrders = orders;

  const handleExportCsv = async () => {
    let exportList = filteredOrders;
    if ((data?.total || 0) > filteredOrders.length) {
      try {
        const exportQuery = new URLSearchParams({ limit: '1000', page: '1', q: searchQuery, status: statusFilter });
        const res = await fetch('/api/orders?' + exportQuery.toString());
        if (res.ok) {
          const allData = await res.json();
          if (Array.isArray(allData.orders) && allData.orders.length > 0) {
            exportList = allData.orders;
          }
        }
      } catch {
        // Fallback to currently loaded orders if full export fetch fails.
      }
    }
    if (exportList.length === 0) return;
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Order Number', 'Date', 'Customer Name', 'Phone', 'Address', 'Zone', 'Items', 'Subtotal', 'Delivery Fee', 'Discount', 'COD Total', 'Status', 'Courier', 'Tracking Code'];
    const rows = exportList.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toISOString(),
      o.customer.name,
      o.customer.phone,
      o.customer.address,
      o.customer.deliveryZoneName || o.customer.deliveryZone || '',
      o.items.map((i) => `${i.title}${i.variantName ? ` (${i.variantName})` : ''} x${i.quantity}`).join('; '),
      o.subtotal,
      o.deliveryFee,
      o.discount || 0,
      o.totalAmount,
      o.status,
      o.courier?.provider || '',
      o.courier?.trackingCode || '',
    ].map(esc).join(','));
    const csv = [headers.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ishara-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="space-y-6 print:hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
            Orders & Cash on Delivery Fulfillment
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Process incoming guest orders, assign courier providers, track parcels, and print COD invoices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            disabled={filteredOrders.length === 0}
            className="px-4 py-2.5 bg-surface border border-line hover:bg-page disabled:opacity-50 text-ink text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={fetchOrders}
            disabled={isLoading}
            className="px-4 py-2.5 bg-surface border border-line hover:bg-page text-ink text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-brand-ink' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface p-4 rounded-2xl border border-line shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search by order #, customer or phone..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 bg-page border border-line rounded-xl text-xs text-ink focus:outline-none focus:border-brand"
          />
          <Search className="w-4 h-4 text-muted absolute left-3 top-3" />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto no-scrollbar">
          {['all', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'].map((st) => (
            <button
              key={st}
              onClick={() => { setStatusFilter(st); setPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize shrink-0 transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-brand text-on-primary shadow-xs'
                  : 'bg-page text-muted hover:bg-surface border border-line'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {listError && <div role="alert" className="p-4 border border-line rounded-xl text-sm">{listError} <button className="text-brand-ink underline ml-2" onClick={fetchOrders}>Retry</button></div>}
      <ListPagination page={data?.page || 1} totalPages={data?.totalPages || 1} total={data?.total || 0} loading={isLoading} onPage={setPage} />
      {actionError && <p role="alert" className="text-sm text-brand-ink">{actionError}</p>}
      {/* Orders Table */}
      <div className="bg-surface rounded-3xl border border-line shadow-xs overflow-hidden">
        <div className="overflow-x-auto" aria-busy={isLoading} inert={isLoading}>
          <table className="w-full text-left text-xs">
            <thead className="bg-page text-muted uppercase tracking-wider border-b border-line">
              <tr>
                <th className="py-4 px-6 font-semibold">Order #</th>
                <th className="py-4 px-6 font-semibold">Customer & Destination</th>
                <th className="py-4 px-6 font-semibold">Items Snapshot</th>
                <th className="py-4 px-6 font-semibold">COD Total</th>
                <th className="py-4 px-6 font-semibold">Courier Tracking</th>
                <th className="py-4 px-6 font-semibold">Status</th>
                <th className="py-4 px-6 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <span>{isLoading ? 'Loading orders…' : listError ? 'Orders could not be loaded.' : 'No orders found matching the criteria.'}</span>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => (
                  <tr key={ord.orderNumber} className="hover:bg-page/50 transition-colors">
                    <td className="py-4 px-6">
                      <span className="font-extrabold text-brand-ink block">{ord.orderNumber}</span>
                      <span className="text-[11px] text-muted">
                        {new Date(ord.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </span>
                    </td>
                    <td className="py-4 px-6 max-w-xs">
                      <span className="font-bold block">{ord.customer.name}</span>
                      <span className="text-[11px] text-muted block">{ord.customer.phone}</span>
                      <span className="text-[11px] text-muted line-clamp-1">{ord.customer.address}</span>
                    </td>
                    <td className="py-4 px-6 min-w-[240px] max-w-sm">
                      <div className="space-y-2">
                        {ord.items.slice(0, 3).map((item, idx) => (
                          <div key={`${item.productId}-${item.variantSku || idx}`} className="flex items-center gap-2.5">
                            <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-line bg-page shrink-0">
                              <Image
                                src={item.image || '/images/ishara-emblem.png'}
                                alt={item.title}
                                fill
                                sizes="40px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-ink truncate">{item.title}</span>
                                <span className="px-1.5 py-0.5 rounded-md bg-subtle border border-line text-[10px] font-bold text-ink shrink-0">
                                  ×{item.quantity}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                {item.variantName ? (
                                  <span className="px-1.5 py-0.5 rounded bg-brand-soft text-brand-ink text-[10px] font-semibold">
                                    {item.variantName}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-muted">Standard</span>
                                )}
                                {item.variantSku && (
                                  <span className="text-[10px] font-mono text-muted">
                                    {item.variantSku}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                        {ord.items.length > 3 && (
                          <span className="text-[11px] font-semibold text-brand-ink block">
                            +{ord.items.length - 3} more {ord.items.length - 3 === 1 ? 'item' : 'items'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6 font-black text-ink">
                      ৳{ord.totalAmount.toLocaleString()} BDT
                    </td>
                    <td className="py-4 px-6">
                      {ord.courier?.trackingCode ? (
                        <div>
                          <span className="text-[11px] font-bold text-ink block">
                            {ord.courier.provider && ord.courier.provider !== 'Manual'
                              ? ord.courier.provider
                              : 'Manual Courier'}
                          </span>
                          <span className="text-[11px] font-mono text-brand-ink">
                            {ord.courier.trackingCode}
                          </span>
                        </div>
                      ) : ord.courier?.provider && ord.courier.provider !== 'Manual' ? (
                        <div>
                          <span className="text-[11px] font-bold text-ink block">
                            {ord.courier.provider}
                          </span>
                          <span className="text-[11px] text-muted italic">Awaiting tracking #</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      {(() => {
                        const isTerminal = getNextOrderStatuses(ord.status).length === 0;
                        const statusMeta = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;
                        return (
                          <select
                            value={ord.status}
                            disabled={isTerminal}
                            title={
                              isTerminal
                                ? 'Final status — stock restored, no further transitions allowed'
                                : 'Select next order status'
                            }
                            onChange={(e) =>
                              handleRequestStatusChange(ord, e.target.value as OrderStatus)
                            }
                            className={`text-xs py-1.5 px-3 rounded-xl font-bold uppercase tracking-wider border focus:outline-none ${
                              isTerminal ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'
                            } ${statusMeta.badgeClass}`}
                          >
                            {ORDER_STATUS_LIST.map((st) => (
                              <option
                                key={st}
                                value={st}
                                disabled={!canTransitionOrder(ord.status, st)}
                              >
                                {ORDER_STATUS_META[st].label}
                              </option>
                            ))}
                          </select>
                        );
                      })()}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedOrder(ord)}
                          className="p-2 rounded-xl border border-line hover:text-brand-ink hover:bg-page transition-colors cursor-pointer"
                          title="View order details and assign courier"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setInvoiceOrder(ord)}
                          className="p-2 rounded-xl border border-line hover:text-brand-ink hover:bg-page transition-colors cursor-pointer"
                          title="Print COD invoice / slip"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      </div>

      {/* Status Change Confirmation Popup */}
      {pendingStatusChange && (
        <div className="fixed inset-0 z-50 bg-overlay/60 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-surface w-full max-w-md rounded-3xl shadow-2xl border border-line overflow-hidden">
            <div className="p-5 bg-page border-b border-line flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-ink">Confirm Status Change</h3>
                <p className="text-xs text-muted mt-0.5">
                  {pendingStatusChange.order.orderNumber} · {pendingStatusChange.order.customer.name}
                </p>
              </div>
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => setPendingStatusChange(null)}
                className="p-1.5 text-muted hover:text-ink rounded-xl transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center justify-center gap-3 py-2 bg-page rounded-2xl border border-line">
                <span
                  className={`px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider border ${
                    ORDER_STATUS_META[pendingStatusChange.order.status].badgeClass
                  }`}
                >
                  {ORDER_STATUS_META[pendingStatusChange.order.status].label}
                </span>
                <ArrowRight className="w-4 h-4 text-muted" />
                <span
                  className={`px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider border ${
                    ORDER_STATUS_META[pendingStatusChange.nextStatus].badgeClass
                  }`}
                >
                  {ORDER_STATUS_META[pendingStatusChange.nextStatus].label}
                </span>
              </div>

              {(pendingStatusChange.nextStatus === 'cancelled' ||
                pendingStatusChange.nextStatus === 'returned') && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    This will automatically return the ordered item stock back to inventory and lock the order from further status changes.
                  </span>
                </div>
              )}

              {pendingStatusChange.nextStatus === 'delivered' && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                  Marking as <strong>Delivered</strong> records the Cash on Delivery payment (৳
                  {pendingStatusChange.order.totalAmount.toLocaleString()} BDT) as Paid.
                </div>
              )}

              {(pendingStatusChange.nextStatus === 'cancelled' ||
                pendingStatusChange.nextStatus === 'returned') && (
                <div>
                  <label className="text-[11px] font-bold text-ink block mb-1">
                    Reason for {ORDER_STATUS_META[pendingStatusChange.nextStatus].label} (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Customer unreachable / cancelled on phone"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    className="w-full bg-page border border-line rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              )}

              {modalError && (
                <p role="alert" className="text-xs font-semibold text-red-700">
                  {modalError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => setPendingStatusChange(null)}
                  className="px-4 py-2 bg-page hover:bg-subtle border border-line text-ink text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={handleConfirmStatusChange}
                  className="px-4 py-2 bg-brand hover:bg-brand-hover text-on-primary text-xs font-bold rounded-xl transition-colors shadow-xs"
                >
                  {isUpdatingStatus ? 'Updating...' : 'Confirm Change'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <OrderDetailModal
          key={selectedOrder.orderNumber}
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onOrderUpdated={handleOrderUpdated}
          onOpenInvoice={(ord) => {
            setSelectedOrder(null);
            setInvoiceOrder(ord);
          }}
        />
      )}

      {/* Order Invoice Modal */}
      {invoiceOrder && (
        <OrderInvoiceModal
          order={invoiceOrder}
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </>
  );
}
