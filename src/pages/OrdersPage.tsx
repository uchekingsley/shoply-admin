import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Clock, ChevronRight } from 'lucide-react';
import { adminApi, formatNaira } from '../lib/api';
import type { OrderStatus } from '../types/admin';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { AppColors } from '../lib/theme';

const STATUS_TABS: Array<'All' | OrderStatus> = [
  'All',
  'Processing',
  'Shipped',
  'In Transit',
  'Delivered',
  'Return Requested',
  'Cancelled',
];

export function OrdersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialStatus = (searchParams.get('status') as 'All' | OrderStatus) || 'All';
  const initialPayment = searchParams.get('payment') === 'needs_refund' ? 'needs_refund' : 'all';
  const initialQ = searchParams.get('q') || '';

  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>(initialStatus);
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'needs_refund'>(initialPayment);
  const [areaFilter, setAreaFilter] = useState<string>('all');
  const [search, setSearch] = useState(initialQ);
  const [toast, setToast] = useState<string | null>(null);

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: adminApi.listOrders,
  });

  const expireMutation = useMutation({
    mutationFn: adminApi.expireStaleOrders,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      setToast(`Expired ${res.expiredCount} stale unpaid order(s).`);
      setTimeout(() => setToast(null), 4000);
    },
  });

  const orders = ordersQuery.data || [];
  const needsRefundCount = orders.filter((o) => o.paymentStatus === 'needs_refund').length;
  const areaCounts = orders.reduce<Record<string, number>>((acc, o) => {
    const area = (o.deliveryAddress?.cityOrLga || '').trim();
    if (area) acc[area] = (acc[area] || 0) + 1;
    return acc;
  }, {});
  const areaOptions = Object.entries(areaCounts).sort((a, b) => b[1] - a[1]);

  const filtered = orders.filter((order) => {
    const matchesStatus = statusFilter === 'All' || order.status === statusFilter;
    const matchesPayment = paymentFilter === 'all' || order.paymentStatus === 'needs_refund';
    const matchesArea =
      areaFilter === 'all' ||
      (order.deliveryAddress?.cityOrLga || '').trim().toLowerCase() === areaFilter.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      order.id.toLowerCase().includes(q) ||
      (order.deliveryAddress?.fullName || '').toLowerCase().includes(q) ||
      (order.deliveryAddress?.cityOrLga || '').toLowerCase().includes(q) ||
      (order.paymentReference || '').toLowerCase().includes(q);
    return matchesStatus && matchesPayment && matchesArea && matchesQuery;
  });

  const handleStatusTab = (tab: 'All' | OrderStatus) => {
    setStatusFilter(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'All') next.delete('status');
    else next.set('status', tab);
    setSearchParams(next);
  };

  const handlePaymentFilter = (nextVal: 'all' | 'needs_refund') => {
    setPaymentFilter(nextVal);
    const next = new URLSearchParams(searchParams);
    if (nextVal === 'all') next.delete('payment');
    else next.set('payment', nextVal);
    setSearchParams(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Orders &amp; Fulfillment</h1>
          <p className="text-sm text-black/60">
            Track Paystack payments, update delivery milestones, and notify customers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => expireMutation.mutate()}
          disabled={expireMutation.isPending}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white border border-black/15 hover:bg-black/5 disabled:opacity-50 transition-colors"
        >
          <Clock className="w-4 h-4 text-amber-600" />
          <span>{expireMutation.isPending ? 'Expiring...' : 'Expire Stale Unpaid (30m+)'}</span>
        </button>
      </div>

      {needsRefundCount > 0 && (
        <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-300 text-orange-950 text-xs font-semibold flex flex-wrap items-center justify-between gap-3">
          <span>
            {needsRefundCount} order(s) have payment status <strong>Needs Refund</strong> (cancelled
            paid order or late Paystack charge).
          </span>
          <button
            type="button"
            onClick={() => {
              const nextPayment = paymentFilter === 'needs_refund' ? 'all' : 'needs_refund';
              setPaymentFilter(nextPayment);
              const next = new URLSearchParams(searchParams);
              if (nextPayment === 'all') {
                next.delete('payment');
              } else {
                setStatusFilter('All');
                next.delete('status');
                next.set('payment', nextPayment);
              }
              setSearchParams(next);
            }}
            className="px-3 py-1.5 rounded-lg bg-orange-900 text-white hover:bg-orange-950 transition-colors"
          >
            {paymentFilter === 'needs_refund' ? 'Show All Payments' : 'Filter Needs Refund'}
          </button>
        </div>
      )}

      {toast && (
        <div className={`p-3.5 rounded-xl bg-[${AppColors.freshLime}]/20 border border-[${AppColors.freshLime}] text-sm font-semibold`}>
          {toast}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-black/5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleStatusTab(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  statusFilter === tab
                    ? 'bg-[${AppColors.obsidian}] text-white'
                    : 'bg-[${AppColors.surface}] text-black/70 hover:bg-black/10'
                }`}
              >
                {tab}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                handlePaymentFilter(paymentFilter === 'needs_refund' ? 'all' : 'needs_refund')
              }
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                paymentFilter === 'needs_refund'
                  ? 'bg-orange-900 text-white border-orange-900'
                  : 'bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100'
              }`}
            >
              Needs Refund ({needsRefundCount})
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
            {areaOptions.length > 0 && (
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                className={`px-3 py-2 text-xs font-semibold rounded-xl bg-[${AppColors.surface}] border border-transparent focus:border-[${AppColors.freshLime}] focus:bg-white outline-none`}
              >
                <option value="all">All Areas ({orders.length})</option>
                {areaOptions.map(([area, count]) => (
                  <option key={area} value={area}>
                    {area} ({count})
                  </option>
                ))}
              </select>
            )}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-black/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by ID, customer, area, ref..."
                className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[${AppColors.surface}] border border-transparent focus:border-[${AppColors.freshLime}] focus:bg-white outline-none`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`bg-[${AppColors.surface}] text-xs font-semibold text-black/60`}>
              <tr>
                <th className="px-6 py-3.5">Order ID</th>
                <th className="px-6 py-3.5">Customer &amp; City</th>
                <th className="px-6 py-3.5">Items</th>
                <th className="px-6 py-3.5">Total</th>
                <th className="px-6 py-3.5">Payment</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {ordersQuery.isError ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-rose-700">
                    {ordersQuery.error instanceof Error
                      ? ordersQuery.error.message
                      : 'Failed to load orders.'}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-black/50">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    className={`hover:bg-[${AppColors.surface}]/70 cursor-pointer transition-colors`}
                  >
                    <td className="px-6 py-4 font-bold">{order.id}</td>
                    <td className="px-6 py-4">
                      <p className="font-semibold">{order.deliveryAddress?.fullName}</p>
                      <p className="text-xs text-black/50">
                        {order.deliveryAddress?.cityOrLga}, {order.deliveryAddress?.state}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs text-black/70">
                      {order.items.reduce((acc, i) => acc + i.quantity, 0)} item(s)
                    </td>
                    <td className="px-6 py-4 font-bold">{formatNaira(order.total)}</td>
                    <td className="px-6 py-4">
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-6 py-4">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/orders/${order.id}`);
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[${AppColors.surface}] hover:bg-[${AppColors.freshLime}] transition-colors`}
                      >
                        <span>Manage</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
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

