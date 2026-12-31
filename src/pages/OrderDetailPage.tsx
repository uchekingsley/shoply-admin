import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bell, MapPin, CreditCard, User, ExternalLink, Bike } from 'lucide-react';
import { adminApi, formatNaira } from '../lib/api';
import type { OrderStatus } from '../types/admin';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { AppColors } from '../lib/theme';

const ORDER_STATUSES: OrderStatus[] = [
  'Processing',
  'Shipped',
  'In Transit',
  'Delivered',
  'Return Requested',
  'Cancelled',
];

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: adminApi.listOrders,
  });

  const order = (ordersQuery.data || []).find((o) => o.id === id);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | ''>('');
  const [selectedRiderId, setSelectedRiderId] = useState('');
  const [riderFee, setRiderFee] = useState('1500');
  const [assignedPin, setAssignedPin] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const ridersQuery = useQuery({
    queryKey: ['riders'],
    queryFn: adminApi.listRiders,
  });

  const activeDeliveriesQuery = useQuery({
    queryKey: ['admin-active-deliveries'],
    queryFn: () => adminApi.listDeliveries('assigned,accepted,picked_up,in_transit'),
  });

  const activeStopsByRider = (activeDeliveriesQuery.data || []).reduce<Record<string, number>>(
    (acc, del) => {
      acc[del.riderId] = (acc[del.riderId] || 0) + 1;
      return acc;
    },
    {}
  );

  const returnPhotosQuery = useQuery({
    queryKey: ['order-return-photos', id],
    queryFn: () => adminApi.getOrderReturnPhotos(id!),
    enabled: Boolean(
      id && order && (order.status === 'Return Requested' || (order.returnPhotos?.length ?? 0) > 0)
    ),
  });

  const approvedRiders = (ridersQuery.data || [])
    .filter((r) => r.verificationStatus === 'approved')
    .sort((a, b) => Number(b.isOnline) - Number(a.isOnline));

  const assignMutation = useMutation({
    mutationFn: () => {
      const parsedFee = Number(riderFee);
      if (!Number.isFinite(parsedFee) || parsedFee < 0) {
        return Promise.reject(new Error('Rider fee must be a valid non-negative number.'));
      }
      return adminApi.assignRider(id!, selectedRiderId, parsedFee);
    },
    onSuccess: (delivery) => {
      queryClient.invalidateQueries({ queryKey: ['admin-active-deliveries'] });
      setAssignedPin(delivery.deliveryPin || null);
      setFeedback({ ok: true, text: `Rider assigned! Customer delivery PIN: ${delivery.deliveryPin}` });
    },
    onError: (err) => {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Unable to assign rider.',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: OrderStatus) => adminApi.updateOrderStatus(id!, status),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      setFeedback({
        ok: true,
        text: `Order ${updated.id} updated to "${updated.status}" and customer notified.`,
      });
      setTimeout(() => setFeedback(null), 5000);
    },
    onError: (err) => {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Unable to update order status.',
      });
    },
  });

  if (ordersQuery.isLoading) {
    return <div className="p-8 text-sm text-black/60">Loading order details...</div>;
  }

  if (!order) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-black/5 text-center space-y-4">
        <p className="font-bold text-lg">Order "{id}" not found</p>
        <button
          type="button"
          onClick={() => navigate('/orders')}
          className={`px-4 py-2 rounded-xl bg-[${AppColors.obsidian}] text-white text-xs font-semibold`}
        >
          Back to Orders
        </button>
      </div>
    );
  }

  const currentStatus = (selectedStatus || order.status) as OrderStatus;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="p-2.5 rounded-xl bg-white border border-black/10 hover:bg-black/5 transition-colors"
            aria-label="Back to Orders"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight">{order.id}</h1>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-xs text-black/55 mt-0.5">
              Placed {new Date(order.createdAt).toLocaleString()} • {order.courierHub}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={currentStatus}
            onChange={(e) => setSelectedStatus(e.target.value as OrderStatus)}
            className={`px-3.5 py-2.5 rounded-xl bg-white border border-black/15 text-xs font-semibold outline-none focus:border-[${AppColors.freshLime}]`}
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => statusMutation.mutate(currentStatus)}
            disabled={statusMutation.isPending}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] hover:bg-[${AppColors.freshLimeHover}] disabled:opacity-50 transition-colors`}
          >
            <Bell className="w-4 h-4" />
            <span>
              {statusMutation.isPending ? 'Updating...' : 'Update & Notify Customer'}
            </span>
          </button>
        </div>
      </div>

      {currentStatus === 'Cancelled' && order.paymentStatus === 'paid' && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold">
          Cancelling a paid order will automatically flag its payment status as{' '}
          <strong>Needs Refund</strong> for manual customer refund processing.
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-semibold ${
            feedback.ok
              ? 'bg-[${AppColors.freshLime}]/20 border-[${AppColors.freshLime}] text-[${AppColors.obsidian}]'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {order.paymentStatus === 'needs_refund' && (
        <div className="bg-orange-50 border border-orange-300 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-orange-950">Refund Required</h2>
            <p className="text-xs text-orange-900/85 mt-0.5">
              This order received a payment of <strong>{formatNaira(order.total)}</strong> that requires
              a customer refund (e.g. cancelled paid order or late Paystack charge on an expired order).
              {order.paymentReference ? (
                <>
                  {' '}
                  Ref: <span className="font-mono font-semibold">{order.paymentReference}</span>
                </>
              ) : null}
            </p>
          </div>
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      )}

      {(order.status === 'Return Requested' || order.returnReason) && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-amber-950">
                Customer Return Request
              </h2>
              <p className="text-xs text-amber-900/80">
                Reason: <span className="font-bold">{order.returnReason || 'Not specified'}</span>
                {order.returnRequestedAt
                  ? ` • Submitted ${new Date(order.returnRequestedAt).toLocaleString()}`
                  : ''}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-200 text-amber-950">
              {order.status}
            </span>
          </div>
          {order.returnNote && (
            <p className="text-sm text-amber-950 bg-white/70 rounded-xl p-3 border border-amber-200">
              {order.returnNote}
            </p>
          )}
          {(returnPhotosQuery.data || []).length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-amber-950">Photo Evidence</p>
              <div className="flex flex-wrap gap-3">
                {(returnPhotosQuery.data || []).map((url, idx) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl overflow-hidden border border-amber-300 hover:opacity-90 transition-opacity"
                  >
                    <img
                      src={url}
                      alt={`Return evidence ${idx + 1}`}
                      className="w-24 h-24 object-cover bg-white"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Itemized Order Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-black/5">
            <h2 className="text-base font-bold">Order Items</h2>
          </div>

          <div className="divide-y divide-black/5">
            {order.items.map((item, idx) => (
              <button
                key={`${item.productId}-${idx}`}
                type="button"
                onClick={() => navigate(`/products/${item.productId}`)}
                className={`w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[${AppColors.surface}]/60 transition-colors`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.productName}
                      className={`w-12 h-12 rounded-xl object-cover bg-[${AppColors.surface}] shrink-0`}
                    />
                  ) : (
                    <div className={`w-12 h-12 rounded-xl bg-[${AppColors.surface}] shrink-0`} />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate flex items-center gap-1.5">
                      <span>{item.productName}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-black/35 shrink-0" />
                    </p>
                    <p className="text-xs text-black/50">
                      {item.variationName || 'Standard'} • Qty {item.quantity} × {formatNaira(item.unitPrice)}
                    </p>
                  </div>
                </div>
                <p className="font-bold text-sm shrink-0">{formatNaira(item.subtotal)}</p>
              </button>
            ))}
          </div>

          <div className={`bg-[${AppColors.surface}] px-6 py-4 space-y-1.5 text-xs`}>
            <div className="flex justify-between text-black/65">
              <span>Subtotal</span>
              <span>{formatNaira(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Promo ({order.promoCode})</span>
                <span>-{formatNaira(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-black/65">
              <span>Delivery Fee</span>
              <span>{formatNaira(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold pt-2 border-t border-black/10">
              <span>Total</span>
              <span>{formatNaira(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Customer + Payment Cards */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <User className={`w-4 h-4 text-[${AppColors.limeText}]`} />
                <span>Customer &amp; Delivery</span>
              </h2>
              <button
                type="button"
                onClick={() =>
                  navigate(`/customers?q=${encodeURIComponent(order.deliveryAddress.fullName)}`)
                }
                className={`text-xs font-semibold text-[${AppColors.limeText}] hover:underline`}
              >
                Profile →
              </button>
            </div>

            <div className="space-y-2 text-xs text-black/75">
              <p className={`text-sm font-bold text-[${AppColors.obsidian}]`}>
                {order.deliveryAddress.fullName}
              </p>
              <p>{order.deliveryAddress.phoneNumber}</p>
              <div className="flex items-start gap-2 pt-2 border-t border-black/5">
                <MapPin className="w-4 h-4 text-black/40 shrink-0 mt-0.5" />
                <div>
                  <p>{order.deliveryAddress.streetAddress}</p>
                  <p>
                    {order.deliveryAddress.cityOrLga}, {order.deliveryAddress.state}
                  </p>
                  {order.deliveryAddress.landmark && (
                    <p className="text-black/50 mt-0.5">
                      Landmark: {order.deliveryAddress.landmark}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <CreditCard className={`w-4 h-4 text-[${AppColors.limeText}]`} />
                <span>Payment</span>
              </h2>
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
            <p className="text-xs text-black/70">{order.paymentLabel}</p>
            <button
              type="button"
              onClick={() =>
                navigate(`/payments?q=${encodeURIComponent(order.paymentReference || order.id)}`)
              }
              className={`w-full text-left px-3 py-2 rounded-xl bg-[${AppColors.surface}] hover:bg-black/5 text-xs font-mono transition-colors flex items-center justify-between`}
            >
              <span>Ref: {order.paymentReference || 'Pending'}</span>
              <ExternalLink className="w-3.5 h-3.5 text-black/40" />
            </button>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-3">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Bike className={`w-4 h-4 text-[${AppColors.limeText}]`} />
              <span>Dispatch Rider</span>
            </h2>
            <select
              value={selectedRiderId}
              onChange={(e) => setSelectedRiderId(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border border-black/15 text-xs font-semibold outline-none focus:border-[${AppColors.freshLime}]`}
            >
              <option value="">Select approved rider...</option>
              {approvedRiders.map((r) => {
                const count = activeStopsByRider[r.userId] || 0;
                const loadLabel = count >= 4 ? `${count}/4 FULL` : `${count}/4 stops`;
                return (
                  <option key={r.userId} value={r.userId}>
                    {r.fullName} ({r.vehicleType} • {r.isOnline ? 'Online' : 'Offline'} • {loadLabel})
                  </option>
                );
              })}
            </select>
            {selectedRiderId && (activeStopsByRider[selectedRiderId] || 0) >= 4 && (
              <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                This rider already has {activeStopsByRider[selectedRiderId]} active stops. Consider
                assigning a rider with lighter load so deliveries stay on time.
              </p>
            )}
            <input
              type="number"
              min={0}
              value={riderFee}
              onChange={(e) => setRiderFee(e.target.value)}
              placeholder="Rider fee (₦)"
              className={`w-full px-3 py-2 rounded-xl border border-black/15 text-xs outline-none focus:border-[${AppColors.freshLime}]`}
            />
            <button
              type="button"
              disabled={!selectedRiderId || assignMutation.isPending}
              onClick={() => assignMutation.mutate()}
              className={`w-full py-2.5 rounded-xl bg-[${AppColors.obsidian}] text-white text-xs font-semibold hover:bg-[${AppColors.obsidianHover}] disabled:opacity-50`}
            >
              {assignMutation.isPending ? 'Assigning...' : 'Assign Rider & Generate PIN'}
            </button>
            {assignedPin && (
              <div className={`p-3 rounded-xl bg-[${AppColors.freshLime}]/20 border border-[${AppColors.freshLime}] text-xs font-bold text-center`}>
                Customer Delivery PIN: <span className="font-mono text-sm">{assignedPin}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

