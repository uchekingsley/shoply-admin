import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  AlertTriangle,
  ArrowUpRight,
  Plus,
  TicketPercent,
  Users,
} from 'lucide-react';
import { adminApi, formatNaira } from '../lib/api';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { AppColors } from '../lib/theme';

export function DashboardPage() {
  const navigate = useNavigate();

  const analyticsQuery = useQuery({
    queryKey: ['analytics'],
    queryFn: adminApi.getAnalytics,
  });

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: adminApi.listOrders,
  });

  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: adminApi.listProducts,
  });

  const analytics = analyticsQuery.data;
  const orders = ordersQuery.data || [];
  const products = productsQuery.data || [];

  const processingCount = analytics?.ordersByStatus?.['Processing'] || 0;
  const lowStockProducts = products.filter((p) =>
    p.variations.some((v) => v.stock <= (p.lowStockThreshold ?? 5))
  );

  const kpis = [
    {
      label: 'Total Paid Revenue',
      value: formatNaira(analytics?.totalRevenue ?? 0),
      sub: 'View Paystack settlements',
      icon: TrendingUp,
      to: '/payments',
      accent: 'bg-[${AppColors.freshLime}]/20 text-[${AppColors.limeText}]',
    },
    {
      label: 'Total Orders',
      value: String(analytics?.totalOrders ?? orders.length),
      sub: 'Manage all customer orders',
      icon: ShoppingBag,
      to: '/orders',
      accent: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Needs Fulfillment',
      value: String(processingCount),
      sub: 'Orders in Processing',
      icon: Clock,
      to: '/orders?status=Processing',
      accent: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Low Stock Variations',
      value: String(analytics?.lowStockCount ?? lowStockProducts.length),
      sub: 'Restock variations ≤ 5 units',
      icon: AlertTriangle,
      to: '/products?filter=low_stock',
      accent: 'bg-rose-50 text-rose-700',
    },
  ];

  const statusEntries = Object.entries(analytics?.ordersByStatus || {});
  const maxStatusCount = Math.max(1, ...statusEntries.map(([, c]) => c));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Dashboard Overview</h1>
          <p className="text-sm text-black/60">
            Live store performance, fulfillment queue, and inventory alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-black/10 hover:bg-black/5 transition-colors"
          >
            View All Orders
          </button>
          <button
            type="button"
            onClick={() => navigate('/products/new')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] hover:bg-[${AppColors.freshLimeHover}] transition-colors`}
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => navigate(kpi.to)}
              className={`group text-left bg-white rounded-2xl p-5 border border-black/5 shadow-sm hover:border-[${AppColors.freshLime}] hover:shadow-md transition-all`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2.5 rounded-xl ${kpi.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowUpRight className={`w-4 h-4 text-black/30 group-hover:text-[${AppColors.obsidian}] transition-colors`} />
              </div>
              <p className="text-xs font-medium text-black/55">{kpi.label}</p>
              <p className="text-2xl font-extrabold tracking-tight mt-1">{kpi.value}</p>
              <p className="text-xs text-black/50 mt-2">{kpi.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Middle grid: Status Breakdown + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-black/5 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold">Orders by Fulfillment Status</h2>
              <p className="text-xs text-black/55">Click any bar to filter the Orders queue</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className={`text-xs font-semibold text-[${AppColors.limeText}] hover:underline`}
            >
              Open Queue →
            </button>
          </div>

          {statusEntries.length === 0 ? (
            <p className="text-sm text-black/50 py-6">No order metrics yet.</p>
          ) : (
            <div className="space-y-3.5">
              {statusEntries.map(([status, count]) => {
                const pct = Math.round((count / maxStatusCount) * 100);
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => navigate(`/orders?status=${encodeURIComponent(status)}`)}
                    className="w-full text-left group"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className={`group-hover:text-[${AppColors.limeText}] transition-colors`}>{status}</span>
                      <span>{count} orders</span>
                    </div>
                    <div className={`h-2.5 w-full rounded-full bg-[${AppColors.surface}] overflow-hidden`}>
                      <div
                        className={`h-full rounded-full bg-[${AppColors.freshLime}] group-hover:bg-[${AppColors.freshLimeHover}] transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className={`bg-[${AppColors.obsidian}] text-white rounded-2xl p-6 flex flex-col justify-between`}>
          <div>
            <h2 className="text-base font-bold mb-1">Quick Shortcuts</h2>
            <p className="text-xs text-white/60 mb-5">Jump straight to common admin tasks</p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/products/new')}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 transition-colors text-xs font-semibold"
              >
                <span className="flex items-center gap-2.5">
                  <Plus className={`w-4 h-4 text-[${AppColors.freshLime}]`} />
                  Create New Product
                </span>
                <ArrowUpRight className="w-4 h-4 text-white/50" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/promos')}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 transition-colors text-xs font-semibold"
              >
                <span className="flex items-center gap-2.5">
                  <TicketPercent className={`w-4 h-4 text-[${AppColors.freshLime}]`} />
                  Manage Promo Codes
                </span>
                <ArrowUpRight className="w-4 h-4 text-white/50" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/customers')}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 transition-colors text-xs font-semibold"
              >
                <span className="flex items-center gap-2.5">
                  <Users className={`w-4 h-4 text-[${AppColors.freshLime}]`} />
                  Browse Customer Directory
                </span>
                <ArrowUpRight className="w-4 h-4 text-white/50" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/settings')}
            className={`mt-6 text-left text-xs text-[${AppColors.freshLime}] hover:underline`}
          >
            Check API Connection &amp; Settings →
          </button>
        </div>
      </div>

      {/* Bottom grid: Recent Orders + Low Stock Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
            <h2 className="text-base font-bold">Recent Orders</h2>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className={`text-xs font-semibold text-[${AppColors.limeText}] hover:underline`}
            >
              See all →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className={`bg-[${AppColors.surface}] text-xs font-semibold text-black/60`}>
                <tr>
                  <th className="px-6 py-3">Order ID</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Total</th>
                  <th className="px-6 py-3">Payment</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {orders.slice(0, 5).map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    className={`hover:bg-[${AppColors.surface}]/70 cursor-pointer transition-colors`}
                  >
                    <td className={`px-6 py-3.5 font-bold text-[${AppColors.obsidian}]`}>
                      {order.id}
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium">{order.deliveryAddress?.fullName || 'Customer'}</p>
                      <p className="text-xs text-black/50">{order.deliveryAddress?.state}</p>
                    </td>
                    <td className="px-6 py-3.5 font-semibold">{formatNaira(order.total)}</td>
                    <td className="px-6 py-3.5">
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-6 py-3.5">
                      <OrderStatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
            <h2 className="text-base font-bold">Low Stock Alerts</h2>
            <button
              type="button"
              onClick={() => navigate('/products?filter=low_stock')}
              className={`text-xs font-semibold text-[${AppColors.limeText}] hover:underline`}
            >
              Manage →
            </button>
          </div>
          <div className="divide-y divide-black/5">
            {lowStockProducts.length === 0 ? (
              <p className="p-6 text-sm text-black/55">All variations are well stocked.</p>
            ) : (
              lowStockProducts.slice(0, 5).map((p) => {
                const lowest = Math.min(...p.variations.map((v) => v.stock));
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => navigate(`/products/${p.id}`)}
                    className={`w-full px-6 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[${AppColors.surface}]/70 transition-colors`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{p.name}</p>
                      <p className="text-xs text-black/50">{p.categoryName || p.categoryId}</p>
                    </div>
                    <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      {lowest} left
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

