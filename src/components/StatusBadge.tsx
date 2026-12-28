import type { OrderStatus, PaymentStatus } from '../types/admin';

const ORDER_STYLES: Record<OrderStatus, string> = {
  Processing: 'bg-amber-50 text-amber-800 border-amber-200',
  Shipped: 'bg-blue-50 text-blue-800 border-blue-200',
  'In Transit': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Return Requested': 'bg-orange-50 text-orange-800 border-orange-200',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};

const PAYMENT_STYLES: Record<PaymentStatus, string> = {
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  failed: 'bg-rose-50 text-rose-800 border-rose-200',
  needs_refund: 'bg-orange-100 text-orange-900 border-orange-300',
};

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  paid: 'Paid',
  pending: 'Pending',
  failed: 'Failed',
  needs_refund: 'Needs Refund',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        ORDER_STYLES[status] || 'bg-gray-100 text-gray-800 border-gray-200'
      }`}
    >
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${
        PAYMENT_STYLES[status] || 'bg-gray-100 text-gray-800 border-gray-200'
      }`}
    >
      {PAYMENT_LABELS[status] || status.replace(/_/g, ' ')}
    </span>
  );
}

