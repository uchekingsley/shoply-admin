import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Ban,
  Bike,
  CheckCircle2,
  FileText,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { FleetMap } from '../components/FleetMap';
import { adminApi, formatNaira } from '../lib/api';
import type { RiderProfile, RiderVerificationStatus } from '../types/admin';

const FILTER_TABS: Array<'all' | RiderVerificationStatus> = [
  'all',
  'pending',
  'approved',
  'suspended',
  'rejected',
];

export function RidersPage() {
  const queryClient = useQueryClient();
  const [section, setSection] = useState<'fleet' | 'issues' | 'payouts'>('fleet');
  const [filter, setFilter] = useState<'all' | RiderVerificationStatus>('all');
  const [onlineOnly, setOnlineOnly] = useState(false);

  // KYC Inspection Modal state
  const [inspectRider, setInspectRider] = useState<RiderProfile | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  // Issue reassignment map: deliveryId -> selected riderId
  const [reassignTargets, setReassignTargets] = useState<Record<string, string>>({});

  const ridersQuery = useQuery({
    queryKey: ['riders'],
    queryFn: adminApi.listRiders,
  });

  const issuesQuery = useQuery({
    queryKey: ['admin-issues'],
    queryFn: () => adminApi.listDeliveries('issue_reported,returning_to_hub,returned_to_hub'),
    enabled: section === 'issues',
  });

  const payoutsQuery = useQuery({
    queryKey: ['admin-payouts'],
    queryFn: adminApi.listRiderPayouts,
    enabled: section === 'payouts',
  });

  const docsQuery = useQuery({
    queryKey: ['rider-docs', inspectRider?.userId],
    queryFn: () => adminApi.getRiderDocuments(inspectRider!.userId),
    enabled: Boolean(inspectRider),
  });

  const verifyMutation = useMutation({
    mutationFn: ({
      userId,
      status,
      reason,
    }: {
      userId: string;
      status: RiderVerificationStatus;
      reason?: string;
    }) => adminApi.verifyRider(userId, status, reason),
    onSuccess: () => {
      setActionError(null);
      setInspectRider(null);
      setRejectionReason('');
      queryClient.invalidateQueries({ queryKey: ['riders'] });
    },
    onError: (err: unknown) => {
      setActionError(err instanceof Error ? err.message : 'Unable to update rider status.');
    },
  });

  const reassignMutation = useMutation({
    mutationFn: ({ deliveryId, riderId }: { deliveryId: string; riderId: string }) =>
      adminApi.reassignDelivery(deliveryId, riderId),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
    },
    onError: (err: unknown) => {
      setActionError(err instanceof Error ? err.message : 'Unable to reassign delivery.');
    },
  });

  const requestReturnMutation = useMutation({
    mutationFn: (deliveryId: string) => adminApi.requestReturnToHub(deliveryId),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
    },
    onError: (err: unknown) => {
      setActionError(err instanceof Error ? err.message : 'Unable to request return to hub.');
    },
  });

  const confirmReturnMutation = useMutation({
    mutationFn: (deliveryId: string) => adminApi.confirmHubReturn(deliveryId),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
    },
    onError: (err: unknown) => {
      setActionError(err instanceof Error ? err.message : 'Unable to confirm hub return.');
    },
  });

  const allRiders = ridersQuery.data || [];
  const approvedRiders = allRiders
    .filter((r) => r.verificationStatus === 'approved')
    .sort((a, b) => Number(b.isOnline) - Number(a.isOnline));

  const riders = allRiders.filter(
    (r) =>
      (filter === 'all' || r.verificationStatus === filter) &&
      (!onlineOnly || r.isOnline)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Riders &amp; Dispatch Fleet</h1>
          <p className="text-sm text-black/60">
            Track live Mapbox rider locations, review KYC documents, resolve delivery issues, and audit payouts.
          </p>
        </div>

        <div className="inline-flex bg-white p-1 rounded-xl border border-black/10 gap-1">
          {(
            [
              { key: 'fleet', label: 'Fleet & KYC', icon: Bike },
              { key: 'issues', label: 'Issues Queue', icon: AlertTriangle },
              { key: 'payouts', label: 'Payouts Audit', icon: Wallet },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                section === key
                  ? 'bg-[#141414] text-[#94C83D]'
                  : 'text-black/70 hover:bg-black/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {section === 'fleet' && (
        <>
          <FleetMap riders={allRiders} />

          <div className="bg-white rounded-2xl p-4 border border-black/5 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors ${
                    filter === tab
                      ? 'bg-[#141414] text-white'
                      : 'bg-[#F4F5F2] text-black/70 hover:bg-black/10'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-black/70 cursor-pointer">
              <input
                type="checkbox"
                checked={onlineOnly}
                onChange={(e) => setOnlineOnly(e.target.checked)}
                className="rounded border-black/20"
              />
              <span>Online riders only</span>
            </label>
          </div>

          <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F4F5F2] text-xs font-semibold text-black/60">
                  <tr>
                    <th className="px-6 py-3.5">Rider</th>
                    <th className="px-6 py-3.5">Vehicle &amp; Plate</th>
                    <th className="px-6 py-3.5">Online</th>
                    <th className="px-6 py-3.5">Earnings</th>
                    <th className="px-6 py-3.5">Verification</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {riders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-sm text-black/50">
                        No riders match the current filter.
                      </td>
                    </tr>
                  ) : (
                    riders.map((rider) => (
                      <tr key={rider.id} className="hover:bg-[#F4F5F2]/50">
                        <td className="px-6 py-4">
                          <p className="font-bold">{rider.fullName || 'Shoply Rider'}</p>
                          <p className="text-xs text-black/55">{rider.email || rider.phoneNumber}</p>
                        </td>
                        <td className="px-6 py-4 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold capitalize">
                            <Bike className="w-3.5 h-3.5 text-[#5d8a14]" />
                            {rider.vehicleType}
                          </span>
                          <p className="text-black/50 font-mono">{rider.plateNumber || 'No plate'}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              rider.isOnline
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {rider.isOnline ? 'Online' : 'Offline'}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-bold">{formatNaira(rider.totalEarnings)}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                              rider.verificationStatus === 'approved'
                                ? 'bg-emerald-50 text-emerald-800'
                                : rider.verificationStatus === 'pending'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-rose-50 text-rose-800'
                            }`}
                          >
                            {rider.verificationStatus}
                          </span>
                          {rider.rejectionReason && (
                            <p className="text-[11px] text-rose-700 mt-1 max-w-44 truncate">
                              {rider.rejectionReason}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setActionError(null);
                                setRejectionReason(rider.rejectionReason || '');
                                setInspectRider(rider);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F4F5F2] text-black/80 hover:bg-black/10"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>KYC</span>
                            </button>
                            {rider.verificationStatus !== 'approved' && (
                              <button
                                type="button"
                                onClick={() =>
                                  verifyMutation.mutate({ userId: rider.userId, status: 'approved' })
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#94C83D] text-[#141414] hover:bg-[#7BB026]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {section === 'issues' && (
        <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-black/5">
            <h2 className="font-bold text-base">Reported Issues & Returns</h2>
            <p className="text-xs text-black/55">
              Request returns back to Ikeja Dispatch Hub, confirm physical receipt with the 4-digit Return PIN, or reassign for redelivery.
            </p>
          </div>
          <div className="divide-y divide-black/5">
            {(issuesQuery.data || []).length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-black/50">
                No open delivery issues or returns right now.
              </div>
            ) : (
              (issuesQuery.data || []).map((del) => {
                const isReturning = del.status === 'returning_to_hub';
                const isReturned = del.status === 'returned_to_hub';
                const badgeClass = isReturned
                  ? 'bg-emerald-50 text-emerald-700'
                  : isReturning
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-rose-50 text-rose-700';
                return (
                  <div
                    key={del.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm">Order #{del.orderId}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeClass}`}>
                          {del.status.replace(/_/g, ' ')}
                        </span>
                        {isReturning && del.returnPin && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#141414] text-[#94C83D]">
                            Hub Return PIN: {del.returnPin}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-black/60">
                        Rider: {del.riderName || del.riderId}
                        {del.riderPhone ? ` (${del.riderPhone})` : ''} • Fee: {formatNaira(del.riderFee)}
                      </p>
                      <p className="text-xs font-semibold text-rose-700">
                        Note: {del.issueNote || 'No details provided'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {del.status === 'issue_reported' && (
                        <button
                          type="button"
                          disabled={requestReturnMutation.isPending}
                          onClick={() => requestReturnMutation.mutate(del.id)}
                          className="px-3.5 py-2 rounded-xl border border-amber-400 bg-amber-50 text-amber-900 text-xs font-bold disabled:opacity-40"
                        >
                          {requestReturnMutation.isPending ? 'Requesting...' : 'Request Return to Hub'}
                        </button>
                      )}
                      {isReturning && (
                        <button
                          type="button"
                          disabled={confirmReturnMutation.isPending}
                          onClick={() => confirmReturnMutation.mutate(del.id)}
                          className="px-3.5 py-2 rounded-xl border border-emerald-500 bg-emerald-50 text-emerald-800 text-xs font-bold disabled:opacity-40"
                        >
                          {confirmReturnMutation.isPending ? 'Confirming...' : 'Confirm Received at Hub'}
                        </button>
                      )}
                      <select
                        value={reassignTargets[del.id] || ''}
                        onChange={(e) =>
                          setReassignTargets((prev) => ({ ...prev, [del.id]: e.target.value }))
                        }
                        className="px-3 py-2 rounded-xl border border-black/15 text-xs font-semibold"
                      >
                        <option value="">Select rider to redeliver...</option>
                        {approvedRiders.map((r) => (
                          <option key={r.userId} value={r.userId}>
                            {r.fullName} ({r.isOnline ? 'Online' : 'Offline'})
                            {r.userId === del.riderId ? ' — Same rider' : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!reassignTargets[del.id] || reassignMutation.isPending}
                        onClick={() =>
                          reassignMutation.mutate({
                            deliveryId: del.id,
                            riderId: reassignTargets[del.id],
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-[#141414] text-[#94C83D] text-xs font-bold disabled:opacity-40"
                      >
                        {reassignMutation.isPending ? 'Assigning...' : isReturned ? 'Redeliver Order' : 'Reassign Order'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {section === 'payouts' && (
        <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F5F2] text-xs font-semibold text-black/60">
                <tr>
                  <th className="px-6 py-3.5">Rider</th>
                  <th className="px-6 py-3.5">Bank</th>
                  <th className="px-6 py-3.5">Reference</th>
                  <th className="px-6 py-3.5">Amount</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {(payoutsQuery.data || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-sm text-black/50">
                      No rider payouts recorded yet.
                    </td>
                  </tr>
                ) : (
                  (payoutsQuery.data || []).map((p) => (
                    <tr key={p.id}>
                      <td className="px-6 py-4">
                        <p className="font-bold">{p.riderName || p.riderId}</p>
                        <p className="text-xs text-black/55">{p.riderEmail || ''}</p>
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <p className="font-semibold">{p.bankName || 'N/A'}</p>
                        <p className="text-black/50 font-mono">{p.accountNumber || ''}</p>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs">{p.reference}</td>
                      <td className="px-6 py-4 font-bold">{formatNaira(p.amount)}</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-[#F4F5F2]">
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {inspectRider && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-lg">{inspectRider.fullName || 'Rider KYC'}</h3>
                <p className="text-xs text-black/55">
                  {inspectRider.vehicleType} • {inspectRider.plateNumber || 'No plate'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectRider(null)}
                className="p-2 rounded-lg hover:bg-black/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {actionError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">
                {actionError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs">
              {(
                [
                  ['National ID (NIN)', docsQuery.data?.idDocumentUrl, inspectRider.idDocumentPath],
                  ['Driver’s License', docsQuery.data?.driversLicenseUrl, inspectRider.driversLicensePath],
                  ['Insurance', docsQuery.data?.vehicleInsuranceUrl, inspectRider.vehicleInsurancePath],
                  ['Live Selfie', docsQuery.data?.selfieUrl, inspectRider.selfiePath],
                ] as const
              ).map(([label, signedUrl, rawPath]) => (
                <div key={label} className="p-3 rounded-xl bg-[#F4F5F2] space-y-1">
                  <p className="font-bold text-black/70">{label}</p>
                  {signedUrl ? (
                    <a
                      href={signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#5d8a14] font-bold underline"
                    >
                      Open Document ↗
                    </a>
                  ) : (
                    <p className="text-black/45">{rawPath ? 'Signing failed' : 'Not uploaded'}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-black/70">
                Rejection / Suspension Reason (required for Reject or Suspend)
              </label>
              <input
                type="text"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Blurry ID photo or expired license"
                className="w-full px-3 py-2 rounded-xl border border-black/15 text-xs outline-none focus:border-[#94C83D]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() =>
                  verifyMutation.mutate({
                    userId: inspectRider.userId,
                    status: 'rejected',
                    reason: rejectionReason,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  verifyMutation.mutate({
                    userId: inspectRider.userId,
                    status: 'suspended',
                    reason: rejectionReason,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Suspend</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  verifyMutation.mutate({ userId: inspectRider.userId, status: 'approved' })
                }
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-bold bg-[#94C83D] text-[#141414]"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
