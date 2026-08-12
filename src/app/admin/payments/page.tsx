'use client';

import { useEffect, useState } from 'react';
import { Loader2, Clock, CheckCircle2, XCircle, Wallet, Smartphone, Building2, CreditCard } from 'lucide-react';

type PaymentMethod = 'easypaisa' | 'jazzcash' | 'card' | 'bank_transfer';
type PaymentStatus = 'pending' | 'awaiting_verification' | 'completed' | 'failed';

interface AdminPaymentRow {
  id: string;
  userId: string;
  user: { name: string; email: string } | null;
  plan: 'standard' | 'premium';
  method: PaymentMethod;
  amount: number;
  currency: string;
  status: PaymentStatus;
  reference: string;
  gatewayReference: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

const MANUAL_METHODS: PaymentMethod[] = ['easypaisa', 'jazzcash', 'bank_transfer'];

const METHOD_LABEL: Record<PaymentMethod, string> = {
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  card: 'Card (Safepay)',
  bank_transfer: 'Bank Transfer',
};

const METHOD_ICON: Record<PaymentMethod, typeof Wallet> = {
  easypaisa: Smartphone,
  jazzcash: Smartphone,
  card: CreditCard,
  bank_transfer: Building2,
};

const STATUS_STYLE: Record<PaymentStatus, string> = {
  pending: 'bg-amber-50 text-amber-600',
  awaiting_verification: 'bg-amber-50 text-amber-600',
  completed: 'bg-accent/10 text-accent',
  failed: 'bg-red-50 text-red-600',
};

const STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'Pending',
  awaiting_verification: 'Awaiting verification',
  completed: 'Completed',
  failed: 'Failed',
};

// What proof the shopper actually submitted for the two simulated
// methods that collect it directly (easypaisa/jazzcash just take a phone
// number; bank transfer takes a sender name + the bank's own reference) —
// this is what the admin is meant to check against their real wallet/bank
// activity before approving.
function metadataSummary(row: AdminPaymentRow): string {
  const m = row.metadata || {};
  if (row.method === 'easypaisa' || row.method === 'jazzcash') {
    return typeof m.phone === 'string' ? `Phone: ${m.phone}` : '—';
  }
  if (row.method === 'bank_transfer') {
    const sender = typeof m.senderName === 'string' ? m.senderName : '—';
    const ref = typeof m.txnRef === 'string' ? m.txnRef : '—';
    return `${sender} · Ref: ${ref}`;
  }
  return row.gatewayReference ? `Tracker: ${row.gatewayReference}` : '—';
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<AdminPaymentRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'review' | 'all'>('review');
  const [actingId, setActingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    fetch('/api/admin/payments')
      .then((res) => res.json())
      .then((data) => {
        if (data?.payments) setPayments(data.payments);
        setLoading(false);
      });
  };

  useEffect(() => { load(); }, []);

  const act = async (row: AdminPaymentRow, action: 'approve' | 'reject') => {
    if (action === 'reject' && !confirm(`Reject this ${METHOD_LABEL[row.method]} submission from ${row.user?.email || row.userId}? They will not be upgraded.`)) {
      return;
    }
    setActingId(row.id);
    setError(null);
    const res = await fetch(`/api/admin/payments/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    setActingId(null);
    if (!res.ok) { setError(data.error || 'Something went wrong.'); return; }
    setPayments((prev) => prev && prev.map((p) => (p.id === row.id ? { ...p, status: data.payment.status } : p)));
  };

  if (loading || !payments) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>;
  }

  const needsReview = payments.filter((p) => MANUAL_METHODS.includes(p.method) && (p.status === 'pending' || p.status === 'awaiting_verification'));
  const visible = tab === 'review' ? needsReview : payments;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 lg:py-16">
      <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">ADMIN PANEL</p>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-2">Payments</h1>
      <p className="text-sm text-muted mb-8 max-w-2xl">
        Card payments are confirmed automatically by Safepay. Easypaisa, JazzCash, and Bank Transfer have no live gateway yet — check the submitted details against your own wallet/bank activity, then approve or reject here. Approving upgrades the user immediately.
      </p>

      {error && <div className="mb-6 px-4 py-3 rounded-xl bg-red-50 text-red-600 text-sm max-w-2xl">{error}</div>}

      <div className="flex items-center gap-2 mb-6">
        <button
          onClick={() => setTab('review')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition ${tab === 'review' ? 'bg-graphite text-white' : 'border border-line text-muted hover:text-graphite'}`}
        >
          Needs review {needsReview.length > 0 && `(${needsReview.length})`}
        </button>
        <button
          onClick={() => setTab('all')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition ${tab === 'all' ? 'bg-graphite text-white' : 'border border-line text-muted hover:text-graphite'}`}
        >
          All payments ({payments.length})
        </button>
      </div>

      <div className="border border-line rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead className="bg-cloud text-muted text-left">
            <tr>
              <th className="px-5 py-3 font-medium">User</th>
              <th className="px-5 py-3 font-medium">Plan</th>
              <th className="px-5 py-3 font-medium">Method</th>
              <th className="px-5 py-3 font-medium">Amount</th>
              <th className="px-5 py-3 font-medium">Submitted details</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Submitted</th>
              <th className="px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const Icon = METHOD_ICON[row.method];
              const reviewable = MANUAL_METHODS.includes(row.method) && (row.status === 'pending' || row.status === 'awaiting_verification');
              return (
                <tr key={row.id} className="border-t border-line align-top">
                  <td className="px-5 py-3">
                    <p className="text-graphite font-medium">{row.user?.name || 'Unknown user'}</p>
                    <p className="text-muted text-xs">{row.user?.email || row.userId}</p>
                  </td>
                  <td className="px-5 py-3 text-graphite capitalize">{row.plan}</td>
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-1.5 text-graphite">
                      <Icon className="w-3.5 h-3.5 text-muted" /> {METHOD_LABEL[row.method]}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-graphite font-medium whitespace-nowrap">{row.currency} {row.amount.toLocaleString('en-US')}</td>
                  <td className="px-5 py-3 text-muted text-xs max-w-[220px]">
                    {metadataSummary(row)}
                    <p className="text-[11px] mt-0.5">Ref: {row.reference}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_STYLE[row.status]}`}>
                      {row.status === 'completed' ? <CheckCircle2 className="w-3 h-3" /> : row.status === 'failed' ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {STATUS_LABEL[row.status]}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-muted text-xs whitespace-nowrap">
                    {new Date(row.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className="px-5 py-3">
                    {reviewable ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => act(row, 'approve')}
                          disabled={actingId === row.id}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-graphite text-white hover:bg-accent transition disabled:opacity-50"
                        >
                          {actingId === row.id ? '…' : 'Approve'}
                        </button>
                        <button
                          onClick={() => act(row, 'reject')}
                          disabled={actingId === row.id}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-line text-muted hover:text-red-500 transition disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-muted text-sm">
                  {tab === 'review' ? 'Nothing waiting on review right now.' : 'No payments yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
