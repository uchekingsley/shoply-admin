export type OrderStatus =
  | 'Processing'
  | 'Shipped'
  | 'In Transit'
  | 'Delivered'
  | 'Return Requested'
  | 'Cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'needs_refund';

export interface DeliveryAddress {
  id?: string;
  fullName: string;
  phoneNumber: string;
  state: string;
  cityOrLga: string;
  streetAddress: string;
  buildingDetails?: string | null;
  landmark?: string | null;
  isDefault?: boolean;
}

export interface OrderItem {
  productId: string;
  productName: string;
  variationName?: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  image?: string | null;
}

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  timelineStep: number;
  estimatedDelivery: string;
  courierHub: string;
  riderInfo?: string | null;
  paymentMethod: string;
  paymentLabel: string;
  paymentStatus: PaymentStatus;
  paymentReference?: string | null;
  deliveryAddress: DeliveryAddress;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  promoCode?: string | null;
  returnReason?: string | null;
  returnNote?: string | null;
  returnPhotos?: string[];
  returnRequestedAt?: string | null;
}

export interface ProductVariation {
  id: string;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  price: number;
  originalPrice?: number | null;
  stock: number;
  isAvailable: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  categoryName?: string | null;
  images: string[];
  price: number;
  originalPrice?: number | null;
  discountPercentage?: number | null;
  rating: number;
  reviewCount: number;
  stockStatus: string;
  lowStockThreshold?: number | null;
  variationOptions?: Record<string, string[]> | null;
  variations: ProductVariation[];
  specifications?: Record<string, string> | null;
  deliveryInfo?: Record<string, string> | null;
  isFlashDeal: boolean;
  isBestSeller: boolean;
  isRecommended: boolean;
  brand?: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  iconName?: string | null;
  image?: string | null;
  description?: string | null;
}

export interface Customer {
  id: string;
  fullName: string;
  email?: string | null;
  phoneNumber?: string | null;
  role: string;
  isGuest: boolean;
  addresses: DeliveryAddress[];
  defaultAddressId?: string | null;
}

export interface PromoCode {
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minSubtotal: number;
  maxUses?: number | null;
  usesCount: number;
  expiresAt?: string | null;
  isActive: boolean;
}

export interface AnalyticsSummary {
  totalRevenue: number;
  totalOrders: number;
  ordersByStatus: Record<string, number>;
  lowStockCount: number;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string | null;
  badge?: string | null;
  imageUrl: string;
  targetRoute: string;
  isActive: boolean;
  sortOrder: number;
}

export type RiderVerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface RiderProfile {
  id: string;
  userId: string;
  fullName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  vehicleType: string;
  plateNumber?: string | null;
  verificationStatus: RiderVerificationStatus;
  rejectionReason?: string | null;
  idDocumentPath?: string | null;
  driversLicensePath?: string | null;
  vehicleInsurancePath?: string | null;
  selfiePath?: string | null;
  isOnline: boolean;
  currentLat?: number | null;
  currentLng?: number | null;
  lastLocationAt?: string | null;
  totalEarnings: number;
  walletBalance?: number;
  createdAt: string;
}

export interface RiderDocuments {
  idDocumentUrl: string | null;
  driversLicenseUrl: string | null;
  vehicleInsuranceUrl: string | null;
  selfieUrl: string | null;
}

export interface DeliveryAssignment {
  id: string;
  orderId: string;
  riderId: string;
  riderName?: string | null;
  riderPhone?: string | null;
  status: string;
  deliveryPin?: string;
  returnPin?: string | null;
  riderFee: number;
  issueNote?: string | null;
  podPhotoPath?: string | null;
  assignedAt: string;
  returnRequestedAt?: string | null;
  returnedToHubAt?: string | null;
}

export type RiderPayoutStatus =
  | 'requested'
  | 'processing'
  | 'success'
  | 'failed'
  | 'reversed'
  | 'rejected';

export interface RiderPayoutItem {
  id: string;
  riderId: string;
  riderName?: string | null;
  riderEmail?: string | null;
  bankAccountId?: string | null;
  bankName?: string | null;
  accountNumber?: string | null;
  accountNumberLast4?: string | null;
  amount: number;
  fee: number;
  netAmount: number;
  status: RiderPayoutStatus;
  reference: string;
  providerStatus?: string | null;
  verifiedAt?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  failureReason?: string | null;
  processedAt?: string | null;
  createdAt: string;
}

export interface ApprovePayoutResult {
  httpStatus: number;
  pendingVerification: boolean;
  message?: string;
  error?: string;
  payout: RiderPayoutItem;
}

export interface WalletMismatch {
  riderId: string;
  cachedWalletBalance: number;
  ledgerBalance: number;
  drift: number;
}

export interface WalletReconcileResult {
  healthy: boolean;
  mismatches: WalletMismatch[];
  stuckPayouts: RiderPayoutItem[];
}

export interface ReconcileSweepResult {
  checkedPayouts: number;
  resolvedPayouts: number;
  checkedOrders: number;
  resolvedOrders: number;
}

