import type {
  AnalyticsSummary,
  ApprovePayoutResult,
  Banner,
  Category,
  Customer,
  DeliveryAssignment,
  Order,
  OrderStatus,
  Product,
  PromoCode,
  ReconcileSweepResult,
  RiderDocuments,
  RiderPayoutItem,
  RiderProfile,
  RiderVerificationStatus,
  WalletReconcileResult,
} from '../types/admin';
import {
  DEMO_ADMIN_USER,
  DEMO_BANNERS,
  DEMO_CATEGORIES,
  DEMO_CUSTOMERS,
  DEMO_ORDERS,
  DEMO_PRODUCTS,
  DEMO_PROMOS,
  DEMO_RIDERS,
} from './demoData';

const STORAGE_KEYS = {
  token: 'shoply_admin_token',
  user: 'shoply_admin_user',
  demo: 'shoply_admin_demo',
};

export function getApiBaseUrl(): string {
  const envUrl = import.meta.env.VITE_API_URL as string | undefined;
  return (envUrl || 'https://shoply-api-7wre.onrender.com/api').replace(/\/+$/, '');
}

export function isDemoMode(): boolean {
  return localStorage.getItem(STORAGE_KEYS.demo) === 'true';
}

export function formatNaira(amount: number): string {
  return `₦${Number(amount || 0).toLocaleString('en-NG')}`;
}

// Mutable in-memory demo store for interactive preview without a live backend
const demoStore = {
  orders: structuredClone(DEMO_ORDERS),
  products: structuredClone(DEMO_PRODUCTS),
  categories: structuredClone(DEMO_CATEGORIES),
  customers: structuredClone(DEMO_CUSTOMERS),
  promos: structuredClone(DEMO_PROMOS),
  staff: [structuredClone(DEMO_ADMIN_USER)],
  banners: structuredClone(DEMO_BANNERS),
  riders: structuredClone(DEMO_RIDERS),
};

let unauthorizedHandler: (() => void) | null = null;
let handling401 = false;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
  handling401 = false;
}

async function requestWithStatus<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<{ status: number; data: T }> {
  const { timeoutMs = 60000, signal: callerSignal, ...rest } = options;
  const token = localStorage.getItem(STORAGE_KEYS.token);
  const headers = new Headers(rest.headers || {});
  if (
    rest.body !== undefined &&
    !headers.has('Content-Type') &&
    !(rest.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      ...rest,
      headers,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && token && unauthorizedHandler && !handling401) {
        handling401 = true;
        unauthorizedHandler();
        setTimeout(() => {
          handling401 = false;
        }, 500);
      }
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return { status: res.status, data: data as T };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError' && timedOut) {
      throw new Error('Server is waking up or network is slow. Please try again.');
    }
    if (err instanceof TypeError) {
      throw new Error('Unable to reach Shoply API. Please check your connection and try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<T> {
  const { data } = await requestWithStatus<T>(path, options);
  return data;
}

export const adminApi = {
  async login(identifier: string, password: string): Promise<{ accessToken: string; user: Customer }> {
    const data = await request<{ accessToken: string; user: Customer }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    if (data.user.role !== 'admin') {
      throw new Error('This account does not have admin privileges (role must be "admin").');
    }
    return data;
  },

  async checkHealth(): Promise<{ status: string; database?: string }> {
    return request('/health');
  },

  async getAnalytics(): Promise<AnalyticsSummary> {
    if (isDemoMode()) {
      const ordersByStatus: Record<string, number> = {};
      let totalRevenue = 0;
      for (const o of demoStore.orders) {
        ordersByStatus[o.status] = (ordersByStatus[o.status] || 0) + 1;
        if (o.paymentStatus === 'paid') totalRevenue += o.total;
      }
      const lowStockCount = demoStore.products
        .flatMap((p) => p.variations)
        .filter((v) => v.stock <= 5).length;
      return {
        totalRevenue,
        totalOrders: demoStore.orders.length,
        ordersByStatus,
        lowStockCount,
      };
    }
    return request<AnalyticsSummary>('/admin/analytics');
  },

  async listOrders(): Promise<Order[]> {
    if (isDemoMode()) return structuredClone(demoStore.orders);
    const data = await request<{ orders: Order[] }>('/admin/orders');
    return data.orders;
  },

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
    if (isDemoMode()) {
      const idx = demoStore.orders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const stepMap: Record<OrderStatus, number> = {
        Processing: 1,
        Shipped: 2,
        'In Transit': 3,
        Delivered: 4,
        'Return Requested': 4,
        Cancelled: 1,
      };
      demoStore.orders[idx] = {
        ...demoStore.orders[idx],
        status,
        timelineStep: stepMap[status],
      };
      return structuredClone(demoStore.orders[idx]);
    }
    const data = await request<{ order: Order }>(`/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return data.order;
  },

  async getOrderReturnPhotos(orderId: string): Promise<string[]> {
    if (isDemoMode()) return [];
    const data = await request<{ orderId: string; photoUrls: string[] }>(
      `/admin/orders/${orderId}/return-photos`
    );
    return data.photoUrls || [];
  },

  async expireStaleOrders(): Promise<{ expiredCount: number }> {
    if (isDemoMode()) {
      let count = 0;
      demoStore.orders = demoStore.orders.map((o) => {
        if (o.paymentStatus === 'pending' && o.status === 'Processing') {
          count += 1;
          return { ...o, status: 'Cancelled' as OrderStatus };
        }
        return o;
      });
      return { expiredCount: count };
    }
    return request<{ expiredCount: number }>('/admin/orders/expire-stale', {
      method: 'POST',
    });
  },

  async listProducts(): Promise<Product[]> {
    if (isDemoMode()) return structuredClone(demoStore.products);
    const data = await request<{ products: Product[] }>('/products?limit=100');
    return data.products;
  },

  async getProduct(id: string): Promise<Product> {
    if (isDemoMode()) {
      const found = demoStore.products.find((p) => p.id === id);
      if (!found) throw new Error('Product not found');
      return structuredClone(found);
    }
    const data = await request<{ product: Product }>(`/products/${id}`);
    return data.product;
  },

  async createProduct(payload: {
    name: string;
    categoryId: string;
    price: number;
    originalPrice?: number | null;
    description: string;
    images: string[];
    brand?: string;
  }): Promise<Product> {
    if (isDemoMode()) {
      const cat = demoStore.categories.find((c) => c.id === payload.categoryId);
      const created: Product = {
        id: `prod-${Math.random().toString(36).slice(2, 8)}`,
        name: payload.name,
        slug: payload.name.toLowerCase().replace(/\s+/g, '-'),
        categoryId: payload.categoryId,
        categoryName: cat?.name || null,
        price: payload.price,
        originalPrice: payload.originalPrice ?? null,
        discountPercentage: null,
        description: payload.description,
        images: payload.images,
        brand: payload.brand || null,
        rating: 5.0,
        reviewCount: 0,
        stockStatus: 'in_stock',
        lowStockThreshold: 5,
        isFlashDeal: false,
        isBestSeller: false,
        isRecommended: true,
        variations: [],
      };
      demoStore.products.unshift(created);
      return structuredClone(created);
    }
    const data = await request<{ product: Product }>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.product;
  },

  async updateProduct(
    productId: string,
    payload: Partial<{
      name: string;
      price: number;
      originalPrice: number | null;
      description: string;
      images: string[];
      brand: string;
    }>
  ): Promise<Product> {
    if (isDemoMode()) {
      const idx = demoStore.products.findIndex((p) => p.id === productId);
      if (idx === -1) throw new Error('Product not found');
      demoStore.products[idx] = { ...demoStore.products[idx], ...payload };
      return structuredClone(demoStore.products[idx]);
    }
    const data = await request<{ product: Product }>(`/admin/products/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data.product;
  },

  async deleteProduct(productId: string): Promise<void> {
    if (isDemoMode()) {
      demoStore.products = demoStore.products.filter((p) => p.id !== productId);
      return;
    }
    await request(`/admin/products/${productId}`, { method: 'DELETE' });
  },

  async updateVariationStock(productId: string, variationId: string, stock: number): Promise<void> {
    if (isDemoMode()) {
      const prod = demoStore.products.find((p) => p.id === productId);
      if (prod) {
        prod.variations = prod.variations.map((v) =>
          v.id === variationId ? { ...v, stock, isAvailable: stock > 0 } : v
        );
      }
      return;
    }
    await request(`/admin/products/${productId}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ variationId, stock }),
    });
  },

  async presignUpload(filename: string, contentType: string): Promise<{ uploadUrl: string; publicUrl: string }> {
    if (isDemoMode()) {
      return {
        uploadUrl: '',
        publicUrl: `https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80&file=${encodeURIComponent(filename)}`,
      };
    }
    return request<{ uploadUrl: string; publicUrl: string }>('/admin/uploads/presign', {
      method: 'POST',
      body: JSON.stringify({ filename, contentType }),
    });
  },

  async listCategories(): Promise<Category[]> {
    if (isDemoMode()) return structuredClone(demoStore.categories);
    const data = await request<{ categories: Category[] }>('/admin/categories');
    return data.categories;
  },

  async createCategory(payload: { name: string; slug?: string; iconName?: string; image?: string }): Promise<Category> {
    if (isDemoMode()) {
      const cat: Category = {
        id: `cat-${Math.random().toString(36).slice(2, 7)}`,
        name: payload.name,
        slug: payload.slug || payload.name.toLowerCase().replace(/\s+/g, '-'),
        iconName: payload.iconName || 'tag',
        image: payload.image || null,
      };
      demoStore.categories.push(cat);
      return structuredClone(cat);
    }
    const data = await request<{ category: Category }>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.category;
  },

  async listCustomers(): Promise<Customer[]> {
    if (isDemoMode()) return structuredClone(demoStore.customers);
    const data = await request<{ customers: Customer[] }>('/admin/customers');
    return data.customers;
  },

  async listPromos(): Promise<PromoCode[]> {
    if (isDemoMode()) return structuredClone(demoStore.promos);
    const data = await request<{ promos: PromoCode[] }>('/admin/promos');
    return data.promos;
  },

  async savePromo(payload: {
    code: string;
    discountType: 'percent' | 'fixed';
    discountValue: number;
    minSubtotal: number;
    maxUses?: number | null;
    isActive: boolean;
  }): Promise<PromoCode> {
    if (isDemoMode()) {
      const code = payload.code.trim().toUpperCase();
      const idx = demoStore.promos.findIndex((p) => p.code === code);
      const promo: PromoCode = {
        code,
        discountType: payload.discountType,
        discountValue: payload.discountValue,
        minSubtotal: payload.minSubtotal,
        maxUses: payload.maxUses ?? null,
        usesCount: idx >= 0 ? demoStore.promos[idx].usesCount : 0,
        expiresAt: null,
        isActive: payload.isActive,
      };
      if (idx >= 0) demoStore.promos[idx] = promo;
      else demoStore.promos.unshift(promo);
      return structuredClone(promo);
    }
    const data = await request<{ promo: PromoCode }>('/admin/promos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.promo;
  },

  async listStaff(): Promise<Customer[]> {
    if (isDemoMode()) return structuredClone(demoStore.staff);
    const data = await request<{ staff: Customer[] }>('/admin/staff');
    return data.staff;
  },

  async createStaff(payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }): Promise<Customer> {
    if (isDemoMode()) {
      const created: Customer = {
        id: `usr-admin-${Math.random().toString(36).slice(2, 7)}`,
        fullName: `${payload.firstName.trim()} ${payload.lastName.trim()}`.trim(),
        email: payload.email.trim().toLowerCase(),
        phoneNumber: null,
        role: 'admin',
        isGuest: false,
        addresses: [],
      };
      demoStore.staff.unshift(created);
      return structuredClone(created);
    }
    const data = await request<{ admin: Customer }>('/admin/staff', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.admin;
  },

  async listBanners(): Promise<Banner[]> {
    if (isDemoMode()) return structuredClone(demoStore.banners);
    const data = await request<{ banners: Banner[] }>('/admin/banners');
    return data.banners;
  },

  async createBanner(payload: {
    title: string;
    subtitle?: string;
    badge?: string;
    imageUrl: string;
    targetRoute: string;
    sortOrder?: number;
  }): Promise<Banner> {
    if (isDemoMode()) {
      const created: Banner = {
        id: `ban-${Math.random().toString(36).slice(2, 8)}`,
        title: payload.title,
        subtitle: payload.subtitle || null,
        badge: payload.badge || null,
        imageUrl: payload.imageUrl,
        targetRoute: payload.targetRoute || '/products',
        isActive: true,
        sortOrder: payload.sortOrder ?? demoStore.banners.length + 1,
      };
      demoStore.banners.push(created);
      return structuredClone(created);
    }
    const data = await request<{ banner: Banner }>('/admin/banners', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.banner;
  },

  async updateBanner(
    bannerId: string,
    payload: Partial<{
      title: string;
      subtitle: string;
      badge: string;
      imageUrl: string;
      targetRoute: string;
      isActive: boolean;
      sortOrder: number;
    }>
  ): Promise<Banner> {
    if (isDemoMode()) {
      const idx = demoStore.banners.findIndex((b) => b.id === bannerId);
      if (idx === -1) throw new Error('Banner not found');
      demoStore.banners[idx] = { ...demoStore.banners[idx], ...payload };
      return structuredClone(demoStore.banners[idx]);
    }
    const data = await request<{ banner: Banner }>(`/admin/banners/${bannerId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data.banner;
  },

  async deleteBanner(bannerId: string): Promise<void> {
    if (isDemoMode()) {
      demoStore.banners = demoStore.banners.filter((b) => b.id !== bannerId);
      return;
    }
    await request(`/admin/banners/${bannerId}`, { method: 'DELETE' });
  },

  async listRiders(): Promise<RiderProfile[]> {
    if (isDemoMode()) return structuredClone(demoStore.riders);
    const data = await request<{ riders: RiderProfile[] }>('/admin/riders');
    return data.riders;
  },

  async verifyRider(
    userId: string,
    status: RiderVerificationStatus,
    rejectionReason?: string
  ): Promise<RiderProfile> {
    if (isDemoMode()) {
      const idx = demoStore.riders.findIndex((r) => r.userId === userId);
      if (idx === -1) throw new Error('Rider not found');
      demoStore.riders[idx] = {
        ...demoStore.riders[idx],
        verificationStatus: status,
        rejectionReason: status === 'approved' ? null : rejectionReason || null,
        isOnline: status === 'approved' ? demoStore.riders[idx].isOnline : false,
      };
      return structuredClone(demoStore.riders[idx]);
    }
    const data = await request<{ riderProfile: RiderProfile }>(
      `/admin/riders/${userId}/verification`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          ...(rejectionReason ? { rejectionReason } : {}),
        }),
      }
    );
    return data.riderProfile;
  },

  async getRiderDocuments(userId: string): Promise<RiderDocuments> {
    if (isDemoMode()) {
      return {
        idDocumentUrl: null,
        driversLicenseUrl: null,
        vehicleInsuranceUrl: null,
        selfieUrl: null,
      };
    }
    const data = await request<{ documents: RiderDocuments }>(
      `/admin/riders/${userId}/documents`
    );
    return data.documents;
  },

  async listDeliveries(status?: string): Promise<DeliveryAssignment[]> {
    if (isDemoMode()) return [];
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    const data = await request<{ deliveries: DeliveryAssignment[] }>(`/admin/deliveries${qs}`);
    return data.deliveries;
  },

  async reassignDelivery(
    deliveryId: string,
    riderId: string,
    riderFee?: number
  ): Promise<DeliveryAssignment> {
    if (isDemoMode()) {
      return {
        id: `del-${Math.random().toString(36).slice(2, 8)}`,
        orderId: 'ORD-DEMO',
        riderId,
        status: 'assigned',
        riderFee: riderFee ?? 1500,
        assignedAt: new Date().toISOString(),
      };
    }
    const data = await request<{ delivery: DeliveryAssignment }>(
      `/admin/deliveries/${deliveryId}/reassign`,
      {
        method: 'POST',
        body: JSON.stringify({ riderId, ...(riderFee !== undefined ? { riderFee } : {}) }),
      }
    );
    return data.delivery;
  },

  async requestReturnToHub(deliveryId: string): Promise<DeliveryAssignment> {
    const data = await request<{ delivery: DeliveryAssignment }>(
      `/admin/deliveries/${deliveryId}/request-return`,
      { method: 'POST' }
    );
    return data.delivery;
  },

  async confirmHubReturn(deliveryId: string): Promise<DeliveryAssignment> {
    const data = await request<{ delivery: DeliveryAssignment }>(
      `/admin/deliveries/${deliveryId}/confirm-hub-return`,
      { method: 'POST' }
    );
    return data.delivery;
  },

  async listRiderPayouts(): Promise<RiderPayoutItem[]> {
    if (isDemoMode()) return [];
    const data = await request<{ payouts: RiderPayoutItem[] }>('/admin/rider-payouts');
    return data.payouts;
  },

  async approveRiderPayout(payoutId: string): Promise<ApprovePayoutResult> {
    if (isDemoMode()) {
      throw new Error('Payout approvals are disabled in demo mode.');
    }
    const { status, data } = await requestWithStatus<{
      payout: RiderPayoutItem;
      message?: string;
      error?: string;
    }>(`/admin/rider-payouts/${encodeURIComponent(payoutId)}/approve`, { method: 'POST' });
    return {
      httpStatus: status,
      pendingVerification: status === 202,
      message: data.message,
      error: data.error,
      payout: data.payout,
    };
  },

  async rejectRiderPayout(payoutId: string, reason: string): Promise<RiderPayoutItem> {
    if (isDemoMode()) {
      throw new Error('Payout rejections are disabled in demo mode.');
    }
    const trimmed = reason.trim();
    if (!trimmed) {
      throw new Error('Rejection reason is required.');
    }
    const data = await request<{ payout: RiderPayoutItem }>(
      `/admin/rider-payouts/${encodeURIComponent(payoutId)}/reject`,
      { method: 'POST', body: JSON.stringify({ reason: trimmed }) }
    );
    return data.payout;
  },

  async verifyRiderPayout(payoutId: string): Promise<RiderPayoutItem> {
    if (isDemoMode()) {
      throw new Error('Paystack verification is disabled in demo mode.');
    }
    const data = await request<{ payout: RiderPayoutItem }>(
      `/admin/rider-payouts/${encodeURIComponent(payoutId)}/verify`,
      { method: 'POST' }
    );
    return data.payout;
  },

  async reconcileRiderWallets(): Promise<WalletReconcileResult> {
    if (isDemoMode()) {
      return { healthy: true, mismatches: [], stuckPayouts: [] };
    }
    return request<WalletReconcileResult>('/admin/rider-wallet/reconcile');
  },

  async reconcilePendingPayments(): Promise<ReconcileSweepResult> {
    if (isDemoMode()) {
      return { checkedPayouts: 0, resolvedPayouts: 0, checkedOrders: 0, resolvedOrders: 0 };
    }
    return request<ReconcileSweepResult>('/admin/payments/reconcile-pending', {
      method: 'POST',
    });
  },

  async assignRider(
    orderId: string,
    riderId: string,
    riderFee: number = 1500
  ): Promise<DeliveryAssignment> {
    if (isDemoMode()) {
      return {
        id: `del-${Math.random().toString(36).slice(2, 8)}`,
        orderId,
        riderId,
        status: 'assigned',
        deliveryPin: String(Math.floor(1000 + Math.random() * 9000)),
        riderFee,
        assignedAt: new Date().toISOString(),
      };
    }
    const data = await request<{ delivery: DeliveryAssignment }>(
      `/admin/orders/${orderId}/assign-rider`,
      { method: 'POST', body: JSON.stringify({ riderId, riderFee }) }
    );
    return data.delivery;
  },
};

export { STORAGE_KEYS };

