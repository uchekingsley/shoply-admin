import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { adminApi, formatNaira } from '../lib/api';
import type { RiderPayoutItem, RiderPayoutStatus } from '../types/admin';
import { AppColors } from '../lib/theme';

const PAYOUT_STATUS_TABS: Array<'all' | RiderPayoutStatus> = [
  'all',
  'requested',
  'processing',
  'success',
  'failed',
  'reversed',
  'rejected',
];

const PAYOUT_BADGE_STYLES: Record<RiderPayoutStatus, string> = {
  requested: 'bg-amber-50 text-amber-800 border-amber-200',
  processing: 'bg-blue-50 text-blue-800 border-blue-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  failed: 'bg-rose-50 text-rose-800 border-rose-200',
  reversed: 'bg-purple-50 text-purple-800 border-purple-200',
  rejected: 'bg-gray-100 text-gray-700 border-gray-200',
};

type FeedbackTone = 'info' | 'warning' | 'error' | 'success';
type PayoutRowAction = 'approve' | 'reject' | 'verify';

interface FeedbackState {
  tone: FeedbackTone;
  text: string;
}

const FEEDBACK_STYLES: Record<FeedbackTone, string> = {
  info: 'bg-blue-50 border-blue-200 text-blue-900',
  warning: 'bg-amber-50 border-amber-300 text-amber-950',
  error: 'bg-rose-50 border-rose-200 text-rose-800',
  success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
};

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

export function PayoutsAuditPanel() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<'all' | RiderPayoutStatus>('all');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  // Per-row busy map prevents cross-row spinner clearing & concurrent double-clicks
  const [busyActions, setBusyActions] = useState<Record<string, PayoutRowAction>>({});
  const [rejectTarget, setRejectTarget] = useState<RiderPayoutItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [lastSweepSummary, setLastSweepSummary] = useState<string | null>(null);

  const setRowBusy = (payoutId: string, action: PayoutRowAction) => {
    setBusyActions((prev) => ({ ...prev, [payoutId]: action }));
  };

  const clearRowBusy = (payoutId: string) => {
    setBusyActions((prev) => {
      if (!(payoutId in prev)) return prev;
      const next = { ...prev };
      delete next[payoutId];
      return next;
    });
  };

  const payoutsQuery = useQuery({
    queryKey: ['admin-payouts'],
    queryFn: adminApi.listRiderPayouts,
  });

  const reconcileQuery = useQuery({
    queryKey: ['admin-wallet-reconcile'],
    queryFn: adminApi.reconcileRiderWallets,
  });

  const invalidatePayoutViews = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-payouts'] });
    queryClient.invalidateQueries({ queryKey: ['admin-wallet-reconcile'] });
    queryClient.invalidateQueries({ queryKey: ['riders'] });
  };

  const approveMutation = useMutation({
    mutationFn: (payoutId: string) => adminApi.approveRiderPayout(payoutId),
    onMutate: (payoutId) => {
      setRowBusy(payoutId, 'approve');
      setFeedback(null);
    },
    onSuccess: (res) => {
      invalidatePayoutViews();
      if (res.pendingVerification) {
        setFeedback({
          tone: 'warning',
          text:
            res.message ||
            res.error ||
            `Payout ${res.payout.reference} is pending verification (HTTP 202). Do not refund manually—click "Verify with Paystack" to confirm.`,
        });
      } else {
        setFeedback({
          tone: 'info',
          text: `Transfer initiated for ${res.payout.reference}. Current status is "${res.payout.status}" until confirmed by Paystack webhook or verification.`,
        });
      }
    },
    onError: (err: unknown) => {
      invalidatePayoutViews();
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to approve payout.',
      });
    },
    onSettled: (_data, _err, payoutId) => clearRowBusy(payoutId),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ payoutId, reason }: { payoutId: string; reason: string }) =>
      adminApi.rejectRiderPayout(payoutId, reason),
    onMutate: ({ payoutId }) => {
      setRowBusy(payoutId, 'reject');
      setRejectError(null);
      setFeedback(null);
    },
    onSuccess: (payout) => {
      invalidatePayoutViews();
      setRejectTarget(null);
      setRejectReason('');
      setRejectError(null);
      setFeedback({
        tone: 'success',
        text: `Payout ${payout.reference} rejected and ${formatNaira(payout.amount)} refunded to rider wallet.`,
      });
    },
    onError: (err: unknown) => {
      invalidatePayoutViews();
      setRejectError(err instanceof Error ? err.message : 'Unable to reject payout.');
    },
    onSettled: (_data, _err, vars) => clearRowBusy(vars.payoutId),
  });

  const verifyMutation = useMutation({
    mutationFn: (payoutId: string) => adminApi.verifyRiderPayout(payoutId),
    onMutate: (payoutId) => {
      setRowBusy(payoutId, 'verify');
      setFeedback(null);
    },
    onSuccess: (payout) => {
      invalidatePayoutViews();
      const reasonSuffix =
        payout.failureReason && (payout.status === 'failed' || payout.status === 'reversed')
          ? ` — ${payout.failureReason}`
          : '';
      setFeedback({
        tone:
          payout.status === 'success'
            ? 'success'
            : payout.status === 'processing'
            ? 'info'
            : 'warning',
        text: `Verified ${payout.reference} with Paystack — status: ${payout.status}${
          payout.providerStatus ? ` (provider: ${payout.providerStatus})` : ''
        }${reasonSuffix}.`,
      });
    },
    onError: (err: unknown) => {
      invalidatePayoutViews();
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to verify payout with Paystack.',
      });
    },
    onSettled: (_data, _err, payoutId) => clearRowBusy(payoutId),
  });

  const sweepMutation = useMutation({
    mutationFn: adminApi.reconcilePendingPayments,
    onSuccess: (res) => {
      invalidatePayoutViews();
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      const summary = `Sweep complete: checked ${res.checkedPayouts} payout(s) (${res.resolvedPayouts} resolved), checked ${res.checkedOrders} order(s) (${res.resolvedOrders} resolved).`;
      setLastSweepSummary(summary);
      setFeedback({ tone: 'info', text: summary });
    },
    onError: (err: unknown) => {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to run pending payment sweep.',
      });
    },
  });

  const payouts = payoutsQuery.data || [];
  const filteredPayouts = payouts.filter(
    (p) => statusFilter === 'all' || p.status === statusFilter
  );

  const counts = payouts.reduce<Record<string, number>>((acc, p) => {
    acc[p.status] = (acc[p.status] || 0) + 1;
    return acc;
  }, {});

  const reconcile = reconcileQuery.data;
  const mismatches = reconcile?.mismatches ?? [];
  const mismatchCount = mismatches.length;
  const stuckPayouts = reconcile?.stuckPayouts ?? [];
  const stuckCount = stuckPayouts.length;
  const mismatchRiderIds = new Set(mismatches.map((m) => m.riderId));
  const isRejectModalBusy = Boolean(rejectTarget && busyActions[rejectTarget.id] === 'reject');

  useEffect(() => {
    if (!rejectTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRejectModalBusy) {
        setRejectError(null);
        setRejectTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rejectTarget, isRejectModalBusy]);

  return (
    <div className="space-y-5">
      {/* Wallet Reconciliation & Pending Sweep Panel */}
      <div className="bg-white rounded-2xl border border-black/5 shadow-sm p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`p-2.5 rounded-xl ${
                reconcileQuery.isLoading
                  ? 'bg-[${AppColors.surface}] text-black/50'
                  : reconcile?.healthy
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {reconcileQuery.isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : reconcile?.healthy ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-base">Wallet Reconciliation</h2>
                {reconcile && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      reconcile.healthy
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {reconcile.healthy ? 'Healthy' : 'Attention Needed'}
                  </span>
                )}
              </div>
              <p className="text-xs text-black/60 mt-0.5">
                {reconcileQuery.isError
                  ? reconcileQuery.error instanceof Error
                    ? reconcileQuery.error.message
                    : 'Failed to load reconciliation status.'
                  : reconcile
                  ? `${mismatchCount} ledger drift mismatch(es) • ${stuckCount} stuck processing payout(s) (30m+)`
                  : 'Checking rider wallets against the authoritative ledger...'}
              </p>
              {lastSweepSummary && (
                <p className="text-xs text-blue-800 font-semibold mt-1">{lastSweepSummary}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => reconcileQuery.refetch()}
              disabled={reconcileQuery.isFetching}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[${AppColors.surface}] text-black/80 hover:bg-black/10 disabled:opacity-50`}
            >
              {reconcileQuery.isFetching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>Check Ledger Health</span>
            </button>
            <button
              type="button"
              onClick={() => sweepMutation.mutate()}
              disabled={sweepMutation.isPending}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[${AppColors.obsidian}] text-[${AppColors.freshLime}] hover:bg-black/85 disabled:opacity-50`}
            >
              {sweepMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{sweepMutation.isPending ? 'Running Sweep...' : 'Run Pending Sweep'}</span>
            </button>
          </div>
        </div>

        {reconcile && mismatchCount > 0 && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 space-y-2">
            <p className="text-xs font-bold text-rose-800">
              Ledger Mismatches (Approvals are blocked for drifted riders until reconciled)
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-rose-900/70">
                  <tr>
                    <th className="py-1 pr-4">Rider ID</th>
                    <th className="py-1 pr-4">Cached Balance</th>
                    <th className="py-1 pr-4">Ledger Balance</th>
                    <th className="py-1">Drift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-200/60 font-mono">
                  {mismatches.map((m) => (
                    <tr key={m.riderId}>
                      <td className="py-1.5 pr-4">{m.riderId}</td>
                      <td className="py-1.5 pr-4">{formatNaira(m.cachedWalletBalance)}</td>
                      <td className="py-1.5 pr-4">{formatNaira(m.ledgerBalance)}</td>
                      <td className="py-1.5 font-bold text-rose-800">
                        {m.drift > 0 ? '+' : m.drift < 0 ? '-' : ''}
                        {formatNaira(Math.abs(m.drift))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {reconcile && stuckCount > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-amber-950">
                Stuck Processing Payouts (30m+ since approval)
              </p>
              <p className="text-xs text-amber-900/85 font-mono break-all">
                {stuckPayouts.map((sp) => sp.reference).join(', ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStatusFilter('processing')}
              className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-semibold hover:bg-amber-950 shrink-0"
            >
              View Processing
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-start justify-between gap-3 ${
            FEEDBACK_STYLES[feedback.tone]
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-60 hover:opacity-100 shrink-0"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Status filter pills */}
      <div className="bg-white rounded-2xl p-4 border border-black/5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {PAYOUT_STATUS_TABS.map((tab) => {
            const count = tab === 'all' ? payouts.length : counts[tab] || 0;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors ${
                  statusFilter === tab
                    ? 'bg-[${AppColors.obsidian}] text-white'
                    : 'bg-[${AppColors.surface}] text-black/70 hover:bg-black/10'
                }`}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => payoutsQuery.refetch()}
          disabled={payoutsQuery.isFetching}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[${AppColors.surface}] text-black/75 hover:bg-black/10 disabled:opacity-50`}
        >
          {payoutsQuery.isFetching ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>Refresh</span>
        </button>
      </div>

      {/* Payouts table */}
      <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`bg-[${AppColors.surface}] text-xs font-semibold text-black/60`}>
              <tr>
                <th className="px-5 py-3.5">Rider</th>
                <th className="px-5 py-3.5">Bank Account</th>
                <th className="px-5 py-3.5">Reference &amp; Timestamps</th>
                <th className="px-5 py-3.5">Gross / Fee / Net Sent</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {payoutsQuery.isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-black/50">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Loading rider payouts...
                    </span>
                  </td>
                </tr>
              ) : payoutsQuery.isError ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-rose-700">
                    {payoutsQuery.error instanceof Error
                      ? payoutsQuery.error.message
                      : 'Failed to load rider payouts.'}
                  </td>
                </tr>
              ) : filteredPayouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-black/50">
                    {payouts.length === 0
                      ? 'No rider payouts recorded yet.'
                      : 'No payouts match the selected status filter.'}
                  </td>
                </tr>
              ) : (
                filteredPayouts.map((p) => {
                  const rowAction = busyActions[p.id];
                  const isRowBusy = Boolean(rowAction);
                  const hasLedgerDrift = mismatchRiderIds.has(p.riderId);
                  const netAmount =
                    typeof p.netAmount === 'number' ? p.netAmount : Math.max(p.amount - p.fee, 0);
                  const reason = p.failureReason || p.rejectionReason;
                  return (
                    <tr key={p.id} className={`hover:bg-[${AppColors.surface}]/40 align-top`}>
                      <td className="px-5 py-4">
                        <p className="font-bold">{p.riderName || p.riderId}</p>
                        <p className="text-xs text-black/55">{p.riderEmail || ''}</p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-semibold">{p.bankName || 'N/A'}</p>
                        <p className="text-black/55 font-mono">
                          {p.accountNumber ||
                            (p.accountNumberLast4 ? `******${p.accountNumberLast4}` : '—')}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs space-y-0.5">
                        <p className="font-mono font-semibold text-black/80">{p.reference}</p>
                        <p className="text-black/50">Requested: {formatDateTime(p.createdAt)}</p>
                        {p.approvedAt && (
                          <p className="text-black/50">Approved: {formatDateTime(p.approvedAt)}</p>
                        )}
                        {p.verifiedAt && (
                          <p className="text-black/50">Verified: {formatDateTime(p.verifiedAt)}</p>
                        )}
                        {p.processedAt && (
                          <p className="text-black/50">Processed: {formatDateTime(p.processedAt)}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs space-y-0.5 whitespace-nowrap">
                        <p className="text-black/70">Gross: {formatNaira(p.amount)}</p>
                        <p className="text-black/50">Fee: {formatNaira(p.fee)}</p>
                        <p className={`text-sm font-extrabold text-[${AppColors.obsidian}]`}>
                          Net: {formatNaira(netAmount)}
                        </p>
                      </td>
                      <td className="px-5 py-4 space-y-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                            PAYOUT_BADGE_STYLES[p.status] ||
                            'bg-[${AppColors.surface}] text-black/75 border-black/10'
                          }`}
                        >
                          {p.status}
                        </span>
                        {p.providerStatus && (
                          <p className="text-[11px] text-black/50">
                            Provider: <span className="font-mono">{p.providerStatus}</span>
                          </p>
                        )}
                        {reason && (
                          <p className="text-[11px] text-rose-700 max-w-52 break-words">{reason}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {p.status === 'requested' && (
                            <>
                              <button
                                type="button"
                                disabled={isRowBusy || hasLedgerDrift}
                                title={
                                  hasLedgerDrift
                                    ? 'Rider wallet has ledger drift; reconcile before approving.'
                                    : undefined
                                }
                                onClick={() => approveMutation.mutate(p.id)}
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] hover:bg-[${AppColors.freshLimeHover}] disabled:opacity-50`}
                              >
                                {rowAction === 'approve' ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {rowAction === 'approve'
                                    ? 'Approving...'
                                    : hasLedgerDrift
                                    ? 'Drift Blocked'
                                    : 'Approve'}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => {
                                  setRejectReason('');
                                  setRejectError(null);
                                  setRejectTarget(p);
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}
                          {p.status === 'processing' && (
                            <button
                              type="button"
                              disabled={isRowBusy}
                              onClick={() => verifyMutation.mutate(p.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 disabled:opacity-50"
                            >
                              {rowAction === 'verify' ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {rowAction === 'verify' ? 'Verifying...' : 'Verify with Paystack'}
                              </span>
                            </button>
                          )}
                          {p.status !== 'requested' && p.status !== 'processing' && (
                            <span className="text-xs text-black/35">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reject Payout Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base">Reject Payout Request</h3>
                <p className="text-xs text-black/55 mt-0.5">
                  {rejectTarget.riderName || rejectTarget.riderId} •{' '}
                  {formatNaira(rejectTarget.amount)} •{' '}
                  <span className="font-mono">{rejectTarget.reference}</span>
                </p>
              </div>
              <button
                type="button"
                disabled={isRejectModalBusy}
                onClick={() => {
                  setRejectError(null);
                  setRejectTarget(null);
                }}
                className="p-1.5 rounded-lg hover:bg-black/5 disabled:opacity-40"
                aria-label="Close reject modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {rejectError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {rejectError}
              </div>
            )}

            <p className={`text-xs text-black/65 bg-[${AppColors.surface}] rounded-xl p-3`}>
              Rejecting this request will refund <strong>{formatNaira(rejectTarget.amount)}</strong>{' '}
              back to the rider&apos;s wallet via an auditable compensating refund transaction.
            </p>

            <div className="space-y-1.5">
              <label
                htmlFor="payout-reject-reason"
                className="text-xs font-bold text-black/75 block"
              >
                Rejection Reason (required)
              </label>
              <textarea
                id="payout-reject-reason"
                rows={3}
                maxLength={500}
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectError) setRejectError(null);
                }}
                placeholder="e.g. Account name mismatch or flagged suspicious activity"
                className={`w-full px-3 py-2 rounded-xl border border-black/15 text-xs outline-none focus:border-[${AppColors.freshLime}]`}
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isRejectModalBusy}
                onClick={() => {
                  setRejectError(null);
                  setRejectTarget(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold bg-[${AppColors.surface}] text-black/75 hover:bg-black/10 disabled:opacity-40`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rejectReason.trim() || isRejectModalBusy}
                onClick={() =>
                  rejectMutation.mutate({ payoutId: rejectTarget.id, reason: rejectReason })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {isRejectModalBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isRejectModalBusy ? 'Rejecting...' : 'Confirm Reject & Refund'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
