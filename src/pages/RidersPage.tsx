import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bike, CheckCircle2, Ban, XCircle } from 'lucide-react';
import { adminApi, formatNaira } from '../lib/api';
import type { RiderVerificationStatus } from '../types/admin';

const FILTER_TABS: Array<'all' | RiderVerificationStatus> = [
  'all',
  'pending',
  'approved',
  'suspended',
  'rejected',
];

export function RidersPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | RiderVerificationStatus>('all');

  const ridersQuery = useQuery({
    queryKey: ['riders'],
    queryFn: adminApi.listRiders,
  });

  const verifyMutation = useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: RiderVerificationStatus }) =>
      adminApi.verifyRider(userId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['riders'] });
    },
  });

  const riders = (ridersQuery.data || []).filter(
    (r) => filter === 'all' || r.verificationStatus === filter
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Riders &amp; Dispatch Fleet</h1>
        <p className="text-sm text-black/60">
          Approve new rider applications, monitor online availability, and manage fleet status.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-black/5 shadow-sm flex flex-wrap gap-1.5">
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
                    No riders in this category.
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
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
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
                        {rider.verificationStatus === 'pending' && (
                          <button
                            type="button"
                            onClick={() =>
                              verifyMutation.mutate({ userId: rider.userId, status: 'rejected' })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        )}
                        {rider.verificationStatus === 'approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              verifyMutation.mutate({ userId: rider.userId, status: 'suspended' })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Suspend</span>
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
    </div>
  );
}

