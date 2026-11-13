import { api, assertSessionGeneration, jsonBody, sessionGeneration } from './client';
import type { Category, User, Product, Order, OrderItem, ShippingAddress, CartItem, OrderTotals } from '../types';
import type { ListingMetadata } from '../types/listingMetadata';
import type { SellerOrderAction } from '../types/order';
import type { PricingInput, PricingSuggestion, PricingStage } from '../types/pricing';
import { readPricingResponse } from './pricing-stream';
export interface Page<T> { items: T[]; total: number; page: number; limit: number }
export interface ApiProduct extends Product { seller?: User; stock: number; uploads: { id: string | null; url: string }[] }
export interface Upload { id: string; url: string }
export interface AuthResult { accessToken: string; refreshToken: string; user: User }
export interface ListingQuota {
  plan: 'BASIC' | 'PLUS';
  limit: number;
  used: number;
  remaining: number;
  canCreate: boolean;
  isGracePeriod?: boolean;
  daysRemaining?: number;
  graceDaysRemaining?: number;
  planExpiresAt?: string | null;
  planGracePeriodExpiresAt?: string | null;
  lockedListingsCount?: number;
}
export interface PlusPaymentInfo {
  paymentId: string;
  paymentCode: string;
  amount: number;
  bankName: string;
  accountNo: string;
  accountName: string;
  qrUrl: string;
  status: 'PENDING' | 'PAID' | 'EXPIRED';
  expiresAt?: string;
}
export interface PaymentStatusResponse {
  paymentId: string;
  status: 'PENDING' | 'PAID' | 'EXPIRED';
  paidAt?: string | null;
  planStatus: {
    plan: 'BASIC' | 'PLUS';
    isGracePeriod: boolean;
    daysRemaining?: number;
  };
}
export interface SellerOrder { id: string; status: Order['status']; inspection?: 'ACCEPTED' | 'REJECTED' | null; total?: number; subtotal: number; shipping: number; discountAmount: number; createdAt: string; items: OrderItem[] }
export interface SellerOrderDetail extends SellerOrder {
  delivery: { available: true; address: { recipientName: string; phone: string; address: string; instructions?: string } }
    | { available: false; reason: 'NOT_IN_DELIVERY_STATE' | 'LINKED_ORDER_UNSUPPORTED' | 'INVALID_SNAPSHOT' | 'AMBIGUOUS_GROUP' };
}
async function allPages<T>(path: string): Promise<Page<T>> {
  const expected = sessionGeneration();
  const first = await api<Page<T>>(`${path}?limit=100`);
  assertSessionGeneration(expected);
  const items = [...first.items];
  for (let page = 2; (page - 1) * first.limit < first.total; page++) {
    const next = await api<Page<T>>(`${path}?limit=100&page=${page}`);
    assertSessionGeneration(expected);
    items.push(...next.items);
  }
  return { ...first, items };
}
export interface ListingInput extends ListingMetadata {
  name: string; description: string; categoryId: string; price: number; originalPrice: number;
  stock?: number;
  expectedStock?: number;
  condition: Product['condition']; listingType: Product['listingType']; location: string;
  provinceCode?: string; wardCode?: string;
  addressLine?: string | null;
  allowCod: boolean; allowInspection: boolean; ageMin: number; ageMax: number;
  uploadIds?: string[]; status: 'DRAFT' | 'PENDING';
}
export const marketplace = {
  pricingSuggestion: (input: PricingInput, onStage?: (stage: PricingStage) => void, refreshMarket = false) => api<PricingSuggestion>('/products/pricing-suggestion',
    { ...jsonBody({ ...input, ...(refreshMarket ? { refreshMarket: true } : {}) }), headers: { Accept: 'application/x-ndjson' } }, true, response => readPricingResponse(response, onStage)),
  me: () => api<User>('/users/me'),
  user: (id: string) => api<User>(`/users/${encodeURIComponent(id)}`),
  updateAvatar: (avatarUploadId: string) => api<User>('/users/me', jsonBody({avatarUploadId}, 'PATCH')),
  updateProfile: (values: Pick<User, 'name' | 'location' | 'provinceCode' | 'wardCode'>) => api<User>('/users/me', jsonBody(values, 'PATCH')),

  putCart: (id: string, quantity: number) => api<{ productId: string; quantity: number }>(`/cart/items/${encodeURIComponent(id)}`, jsonBody({ quantity }, 'PUT')),
  removeCart: (id: string) => api(`/cart/items/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  favorite: (id: string, add: boolean) => api(`/favorites/${encodeURIComponent(id)}`, { method: add ? 'PUT' : 'DELETE' }),
  deleteProduct: (id: string) => api(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  setProductState: (id: string, status: 'SOLD' | 'HIDDEN') => api(`/products/${encodeURIComponent(id)}/state`, jsonBody({ status }, 'PATCH')),
  sellerOrders: (page: number) => api<Page<SellerOrder>>(`/seller/orders?page=${page}&limit=12`),
  sellerOrder: (id: string) => api<SellerOrderDetail>(`/seller/orders/${encodeURIComponent(id)}`),
  createOrder: (addressId: string, productIds: string[]) => api<Order>('/orders', jsonBody({ addressId, productIds, paymentMethod: 'COD' })),
  inspectOrder: (id: string, accepted: boolean, sellerId?: string) => api<Order>(sellerId ? `/orders/${encodeURIComponent(id)}/sellers/${encodeURIComponent(sellerId)}/inspection` : `/orders/${encodeURIComponent(id)}/inspection`, jsonBody({ accepted })),
  cancelOrder: (id: string, sellerId?: string) => api<Order>(sellerId ? `/orders/${encodeURIComponent(id)}/sellers/${encodeURIComponent(sellerId)}/cancel` : `/orders/${encodeURIComponent(id)}/cancel`, jsonBody({})),
  sellerOrderAction: (id: string, action: SellerOrderAction) => api<{ message: string }>(`/seller/orders/${encodeURIComponent(id)}/action`, jsonBody({ action })),
  categories: () => api<Category[]>('/categories'),
  products: (query = '') => api<Page<ApiProduct>>(`/products?${query}`),
  product: (id: string) => api<ApiProduct>(`/products/${encodeURIComponent(id)}`),
  ownProducts: () => allPages<ApiProduct>('/users/me/products'),
  listingQuota: () => api<ListingQuota>('/users/me/products/quota'),
  registerPlus: () => api<PlusPaymentInfo>('/subscriptions/plus/register', { method: 'POST' }),
  getPlusPaymentStatus: (id: string) => api<PaymentStatusResponse>(`/subscriptions/plus/payment/${encodeURIComponent(id)}`),
  getMyPlan: () => api<any>('/subscriptions/my-plan'),
  favorites: () => api<ApiProduct[]>('/favorites'),
  cart: () => api<{ items: (CartItem & { product: ApiProduct })[]; unavailableItems?: CartItem[]; totals: OrderTotals }>('/cart'),
  addresses: () => api<ShippingAddress[]>('/addresses'),
  orders: () => allPages<Order>('/orders'),
  order: (id: string) => api<Order>(`/orders/${encodeURIComponent(id)}`),
  quote: (productIds: string[]) => api<OrderTotals>('/cart/quote', jsonBody({ productIds })),
  login: (email: string, password: string) => api<AuthResult>('/auth/login', jsonBody({ email, password })),
  register: (email: string, name: string, password: string) => api<{ user: User }>('/auth/register', jsonBody({ email, name, password })),
  google: (credential: string) => api<AuthResult>('/auth/google', jsonBody({ credential })),
  saveListing: (input: ListingInput, id?: string) => api<ApiProduct>(id ? `/products/${id}` : '/products', jsonBody(input, id ? 'PATCH' : 'POST')),
  upload: (files: File[]) => { const body = new FormData(); files.forEach(file => body.append('files', file)); return api<Upload[]>('/uploads/images', { method: 'POST', body }); },
};
