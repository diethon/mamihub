import { api, jsonBody } from './client';
import { management, type Report } from './management.api';
import type { Page, ApiProduct } from './marketplace.api';
import type { User, Order } from '../types';

export interface AdminUser extends User { email: string; suspended: boolean; listingCount: number; orderCount: number; reportCount: number }
export interface AdminListing extends ApiProduct { categoryName: string; seller: AdminUser; reportCount?: number }
export interface AdminReport extends Omit<Report, 'status'> { status: 'PENDING' | 'PROCESSING' | 'REVIEWED' | 'IGNORED'; createdAt: string; reporter: User & { email?: string }; product: { id: string; name: string; sellerId: string } | null; targetUser: AdminUser | null }
export interface AdminOrder extends Omit<Order, 'address' | 'addressId'> { buyer: Pick<User, 'id' | 'name'> }
export interface AdminDashboardData { listingTimeline: { date: string; count: number }[]; listingStatuses: { status: string; count: number }[]; activities: { id: string; type: string; title: string; date: string; url: string }[]; timezone: string }
export interface AdminAuditLog { id: string; actorId: string | null; actorName: string; action: string; targetType: string; targetId: string; targetName: string; reason: string | null; createdAt: string }
export interface Coupon { id: string; name: string; code: string; sourceType: 'PLATFORM' | 'SELLER'; discountType: 'PERCENTAGE' | 'FIXED_AMOUNT'; discountValue: number; maxDiscountAmount: number | null; minOrderAmount: number; usageLimit: number | null; usageLimitPerUser: number | null; usedCount: number; targetType: 'ALL_USERS' | 'NEW_USERS'; startAt: string; endAt: string; status: 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'EXPIRED' | 'DISABLED'; scope: 'GLOBAL' }
export type CouponInput = Omit<Coupon, 'id' | 'usedCount' | 'scope' | 'sourceType' | 'status'> & { sourceType: 'PLATFORM'; status: 'DRAFT' | 'ACTIVE' | 'DISABLED' };
export type AdminFilters = Record<string, string | number | undefined>;
const query = (filters: AdminFilters) => { const params = new URLSearchParams(); const values: AdminFilters = { limit: 20, page: 1, ...filters }; for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== '') params.set(key, String(value)); return params.toString(); };
export const adminApi = {
  ...management,
  dashboard: (days: number) => api<AdminDashboardData>(`/admin/dashboard?days=${days}`),
  listings: (filters: AdminFilters = {}) => api<Page<AdminListing>>(`/admin/products?${query(filters)}`),
  listing: (id: string) => api<AdminListing>(`/admin/products/${encodeURIComponent(id)}`),
  users: (filters: AdminFilters = {}) => api<Page<AdminUser>>(`/admin/users?${query(filters)}`),
  user: (id: string) => api<AdminUser>(`/admin/users/${encodeURIComponent(id)}`),
  reports: (filters: AdminFilters = {}) => api<Page<AdminReport>>(`/admin/reports?${query(filters)}`),
  reportDetail: (id: string) => api<AdminReport & { product: AdminListing | null }>(`/admin/reports/${encodeURIComponent(id)}`),
  auditLogs: (filters: AdminFilters = {}) => api<Page<AdminAuditLog>>(`/admin/audit-logs?${query(filters)}`),
  coupons: (filters: AdminFilters = {}) => api<Page<Coupon>>(`/admin/coupons?${query(filters)}`),
  coupon: (id: string) => api<Coupon>(`/admin/coupons/${encodeURIComponent(id)}`),
  createCoupon: (input: CouponInput) => api<Coupon>('/admin/coupons', jsonBody(input)),
  updateCoupon: (id: string, input: Partial<CouponInput>) => api<Coupon>(`/admin/coupons/${encodeURIComponent(id)}`, jsonBody(input, 'PATCH')),
  orders: (filters: AdminFilters = {}) => api<Page<AdminOrder>>(`/admin/orders?${query(filters)}`),
  order: (id: string) => api<AdminOrder>(`/admin/orders/${encodeURIComponent(id)}`),
  cancelOrderGroup: (id: string, sellerId: string, reason: string) => api<{ message: string }>(`/admin/orders/${encodeURIComponent(id)}/sellers/${encodeURIComponent(sellerId)}/cancel`, jsonBody({ reason })),
};
