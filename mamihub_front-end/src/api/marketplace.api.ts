import { api, jsonBody } from './client';
import type { Category, User, Product, Order, OrderItem, ShippingAddress, CartItem, OrderTotals } from '../types';
export interface Page<T> { items: T[]; total: number; page: number; limit: number }
export interface ApiProduct extends Product { seller?: User; stock: number; uploads: { id: string | null; url: string }[] }
export interface Upload { id: string; url: string }
export interface AuthResult { accessToken: string; refreshToken: string; user: User }
export interface SellerOrder { id: string; status: Order['status']; createdAt: string; address: ShippingAddress; items: OrderItem[] }
async function allPages<T>(path: string): Promise<Page<T>> {
  const first = await api<Page<T>>(`${path}?limit=100`);
  const items = [...first.items];
  for (let page = 2; (page - 1) * first.limit < first.total; page++) {
    const next = await api<Page<T>>(`${path}?limit=100&page=${page}`);
    items.push(...next.items);
  }
  return { ...first, items };
}
export interface ListingInput {
  name: string; description: string; categoryId: string; price: number; originalPrice: number;
  condition: Product['condition']; listingType: Product['listingType']; location: string;
  provinceCode?: string; wardCode?: string;
  allowCod: boolean; allowInspection: boolean; ageMin: number; ageMax: number;
  uploadIds?: string[]; status: 'DRAFT' | 'PENDING';
}
export const marketplace = {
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
  createOrder: (addressId: string, productIds: string[]) => api<Order>('/orders', jsonBody({ addressId, productIds, paymentMethod: 'COD' })),
  inspectOrder: (id: string, accepted: boolean) => api<Order>(`/orders/${encodeURIComponent(id)}/inspection`, jsonBody({ accepted })),
  categories: () => api<Category[]>('/categories'),
  products: (query = '') => api<Page<ApiProduct>>(`/products?${query}`),
  product: (id: string) => api<ApiProduct>(`/products/${encodeURIComponent(id)}`),
  ownProducts: () => allPages<ApiProduct>('/users/me/products'),
  favorites: () => api<ApiProduct[]>('/favorites'),
  cart: () => api<{ items: (CartItem & { product: ApiProduct })[]; totals: OrderTotals }>('/cart'),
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
