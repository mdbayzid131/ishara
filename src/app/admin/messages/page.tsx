'use client';

import React, { useState } from 'react';
import {
  Mail,
  Phone,
  CheckCircle2,
  Eye,
  Trash2,
  RefreshCw,
  MessageSquare,
  Send,
  Reply,
  X,
} from 'lucide-react';
import { useAdminList } from '@/lib/use-admin-list';
import ListPagination from '@/components/admin/ListPagination';

interface ContactMsg {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'resolved';
  adminReply?: string;
  repliedAt?: string | null;
  repliedBy?: string;
  createdAt: string;
}

const STATUS_BADGE: Record<ContactMsg['status'], string> = {
  new: 'bg-brand-soft text-brand-ink',
  read: 'bg-amber-100 text-amber-800',
  resolved: 'bg-emerald-100 text-emerald-800',
};

export default function AdminMessagesPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState('');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);

  const query = new URLSearchParams({ limit: '25', page: String(page), status: statusFilter });
  const { data, isLoading, error, refresh } = useAdminList<{
    messages: ContactMsg[];
    total: number;
    page: number;
    totalPages: number;
  }>('/api/admin/contact?' + query.toString());

  const messages = error ? [] : data?.messages || [];

  const updateStatus = async (id: string, status: ContactMsg['status']) => {
    setActionError('');
    try {
      const res = await fetch(`/api/admin/contact/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not update message');
      }
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Failed to update status');
    }
  };

  const sendReply = async (id: string) => {
    if (replyText.trim().length < 2) return;
    setActionError('');
    setIsSendingReply(true);
    try {
      const res = await fetch(`/api/admin/contact/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ replyText: replyText.trim() }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.success) {
        throw new Error(d.error || 'Could not send email reply');
      }
      setReplyingId(null);
      setReplyText('');
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Failed to send reply');
    } finally {
      setIsSendingReply(false);
    }
  };

  const deleteMessage = async (id: string) => {
    if (!confirm('Delete this message permanently?')) return;
    setActionError('');
    try {
      const res = await fetch(`/api/admin/contact/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not delete message');
      }
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Failed to delete message');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">Customer Messages</h1>
          <p className="text-xs text-muted mt-0.5">
            Full history of inquiries submitted via Contact Us. Reply directly via email.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(['all', 'new', 'read', 'resolved'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatusFilter(s);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize border transition-all ${
                statusFilter === s
                  ? 'bg-brand text-on-primary border-brand'
                  : 'bg-surface text-muted border-line hover:text-ink'
              }`}
            >
              {s}
            </button>
          ))}
          <button
            type="button"
            onClick={refresh}
            className="p-2 bg-surface border border-line rounded-xl text-muted hover:text-ink"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {(error || actionError) && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {actionError || error}
        </div>
      )}

      {messages.length === 0 ? (
        <div className="bg-surface rounded-3xl border border-line p-12 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-muted mx-auto opacity-60" />
          <p className="text-sm font-semibold text-ink">
            {isLoading ? 'Loading messages...' : 'No messages found'}
          </p>
          <p className="text-xs text-muted">
            Customer inquiries from /contact will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className="bg-surface rounded-2xl border border-line p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-sm font-bold text-ink">{m.subject}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${STATUS_BADGE[m.status]}`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    From <span className="font-semibold text-ink">{m.name}</span> ·{' '}
                    {new Date(m.createdAt).toLocaleString('en-GB')}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {m.email && (
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingId(replyingId === m.id ? null : m.id);
                        setReplyText('');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-brand text-on-primary text-xs font-semibold hover:bg-brand-hover flex items-center gap-1"
                    >
                      <Reply className="w-3.5 h-3.5" />
                      <span>Reply Email</span>
                    </button>
                  )}
                  {m.status === 'new' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(m.id, 'read')}
                      className="px-3 py-1.5 rounded-xl bg-subtle border border-line text-xs font-semibold text-ink hover:bg-page flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}
                  {m.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(m.id, 'resolved')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resolve</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteMessage(m.id)}
                    className="p-1.5 rounded-xl border border-line text-muted hover:text-red-600 hover:border-red-200"
                    title="Delete message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-ink bg-subtle p-3.5 rounded-xl whitespace-pre-wrap">
                {m.message}
              </p>

              {m.adminReply && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-1">
                  <p className="text-[11px] font-bold text-emerald-800">
                    Replied by {m.repliedBy || 'Admin'}
                    {m.repliedAt ? ` · ${new Date(m.repliedAt).toLocaleString('en-GB')}` : ''}
                  </p>
                  <p className="text-xs text-emerald-800 whitespace-pre-wrap">{m.adminReply}</p>
                </div>
              )}

              {replyingId === m.id && (
                <div className="bg-page border border-line rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink">
                      Send Email Reply to {m.email}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyingId(null)}
                      className="text-muted hover:text-ink"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write your reply to the customer..."
                    className="w-full px-3 py-2 bg-surface border border-line rounded-xl text-xs text-ink focus:outline-none focus:border-brand"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isSendingReply || replyText.trim().length < 2}
                      onClick={() => sendReply(m.id)}
                      className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-on-primary text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSendingReply ? 'Sending...' : 'Send Reply'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-4 text-xs text-muted">
                {m.phone && (
                  <a href={`tel:${m.phone}`} className="flex items-center gap-1.5 hover:text-brand-ink">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{m.phone}</span>
                  </a>
                )}
                {m.email && (
                  <a href={`mailto:${m.email}`} className="flex items-center gap-1.5 hover:text-brand-ink">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{m.email}</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <ListPagination
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          loading={isLoading}
          onPage={setPage}
        />
      )}
    </div>
  );
}
