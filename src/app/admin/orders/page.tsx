'use client';

import React, { useState } from 'react';
import { useAdminList } from '@/lib/use-admin-list';
import ListPagination from '@/components/admin/ListPagination';
import { Search, Printer, Eye, RefreshCw, Package, Download } from 'lucide-react';
import OrderDetailModal, { AdminOrderDetail } from '@/components/admin/OrderDetailModal';
import OrderInvoiceModal from '@/components/admin/OrderInvoiceModal';
import { OrderStatus } from '@/models/Order';

export default function AdminOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderDetail | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderDetail | null>(null);
  const [actionError, setActionError] = useState('');

  const [page, setPage] = useState(1);
  const listQuery = new URLSearchParams({ limit: '25', page: String(page), q: searchQuery, status: statusFilter });
  const { data, isLoading, error: listError, refresh: fetchOrders } = useAdminList<{ orders: AdminOrderDetail[]; total: number; page: number; totalPages: number }>('/api/orders?' + listQuery.toString());
  const orders = listError ? [] : data?.orders || [];

  const handleQuickStatusChange = async (orderNumber: string, newStatus: OrderStatus) => {
    setActionError('');
    try {
      const res = await fetch(`/api/admin/orders/${orderNumber}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update this order.');
      fetchOrders();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update this order.');
    }
  };

  const handleOrderUpdated = (updated: AdminOrderDetail) => {
    fetchOrders();
    if (selectedOrder?.orderNumber === updated.orderNumber) {
      setSelectedOrder(updated);
    }
  };

  const filteredOrders = orders;

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) return;
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Order Number', 'Date', 'Customer Name', 'Phone', 'Address', 'Zone', 'Items', 'Subtotal', 'Delivery Fee', 'Discount', 'COD Total', 'Status', 'Courier', 'Tracking Code'];
    const rows = filteredOrders.map((o) => [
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
    <div className="space-y-6">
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
                    <td className="py-4 px-6 max-w-xs text-muted">
                      <span className="line-clamp-2">
                        {ord.items.map((i) => `${i.title} (x${i.quantity})`).join(', ')}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-black text-ink">
                      ৳{ord.totalAmount.toLocaleString()} BDT
                    </td>
                    <td className="py-4 px-6">
                      {ord.courier?.trackingCode ? (
                        <div>
                          <span className="text-[11px] font-bold text-ink block">
                            {ord.courier.provider || 'Courier'}
                          </span>
                          <span className="text-[11px] font-mono text-brand-ink">
                            {ord.courier.trackingCode}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <select
                        value={ord.status}
                        onChange={(e) =>
                          handleQuickStatusChange(ord.orderNumber, e.target.value as OrderStatus)
                        }
                        className={`text-xs py-1.5 px-3 rounded-xl font-bold uppercase tracking-wider border focus:outline-none cursor-pointer ${
                          ord.status === 'pending'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : ord.status === 'confirmed'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : ord.status === 'processing'
                            ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            : ord.status === 'shipped'
                            ? 'bg-purple-50 text-purple-800 border-purple-200'
                            : ord.status === 'delivered'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : ord.status === 'returned'
                            ? 'bg-orange-50 text-orange-800 border-orange-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="returned">Returned</option>
                      </select>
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

      {/* Order Detail Modal */}
      {selectedOrder && (
        <OrderDetailModal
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
    </div>
  );
}
