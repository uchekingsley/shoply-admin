import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ArrowUpRight } from 'lucide-react';
import { adminApi, formatNaira } from '../lib/api';
import { PaymentStatusBadge } from '../components/StatusBadge';
import type { PaymentStatus } from '../types/admin';
import { AppColors } from '../lib/theme';

export function PaymentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [search, setSearch] = useState(searchParams.get('q') || '');

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: adminApi.listOrders,
  });

  const orders = ordersQuery.data || [];
  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === 'all' || o.paymentStatus === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      o.id.toLowerCase().includes(q) ||
      (o.paymentReference || '').toLowerCase().includes(q) ||
      (o.deliveryAddress?.fullName || '').toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const paidTotal = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((acc, o) => acc + o.total, 0);
  const pendingTotal = orders
    .filter((o) => o.paymentStatus === 'pending')
    .reduce((acc, o) => acc + o.total, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Payments &amp; Paystack</h1>
        <p className="text-sm text-black/60">
          Inspect Paystack references and payment statuses. Click any row to open its Order Detail.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-black/5 shadow-sm">
          <p className="text-xs font-medium text-black/55">Settled Paystack Volume</p>
          <p className="text-2xl font-extrabold mt-1 text-emerald-700">
            {formatNaira(paidTotal)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-black/5 shadow-sm">
          <p className="text-xs font-medium text-black/55">Pending Checkout Volume</p>
          <p className="text-2xl font-extrabold mt-1 text-amber-700">
            {formatNaira(pendingTotal)}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-black/5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {(['all', 'paid', 'pending', 'failed'] as const).map((tab) => (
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
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-black/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference or order..."
            className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[${AppColors.surface}] outline-none focus:bg-white focus:ring-2 focus:ring-[${AppColors.freshLime}]`}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`bg-[${AppColors.surface}] text-xs font-semibold text-black/60`}>
              <tr>
                <th className="px-6 py-3.5">Reference</th>
                <th className="px-6 py-3.5">Order</th>
                <th className="px-6 py-3.5">Method</th>
                <th className="px-6 py-3.5">Amount</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {filtered.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => navigate(`/orders/${order.id}`)}
                  className={`hover:bg-[${AppColors.surface}]/70 cursor-pointer transition-colors`}
                >
                  <td className="px-6 py-4 font-mono text-xs font-bold">
                    {order.paymentReference || 'Pending'}
                  </td>
                  <td className="px-6 py-4 font-semibold">{order.id}</td>
                  <td className="px-6 py-4 text-xs text-black/70">{order.paymentLabel}</td>
                  <td className="px-6 py-4 font-bold">{formatNaira(order.total)}</td>
                  <td className="px-6 py-4">
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <ArrowUpRight className="w-4 h-4 inline text-black/40" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

