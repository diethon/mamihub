import { api, jsonBody } from './client';
import type { Page, ApiProduct } from './marketplace.api';
import type { Category, User } from '../types';
export type ExchangeStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
export interface Exchange { id: string; requesterId: string; productId: string; status: ExchangeStatus; message: string; product: { name: string; sellerId: string }; requester: { id: string; name: string } }
export type ReportReason = 'SCAM' | 'SPAM' | 'PROHIBITED_PRODUCT' | 'MISLEADING_INFORMATION' | 'INAPPROPRIATE_CONTENT' | 'OTHER';
export interface Report { id: string; productId: string | null; userId: string | null; reason: ReportReason; description: string; status: 'PENDING' | 'REVIEWED' | 'IGNORED' }
export const management = {
  exchanges: (page = 1) => api<Page<Exchange>>(`/exchanges?page=${page}&limit=20`),
  requestItem: (productId: string, message = '') => api<Exchange>('/exchanges', jsonBody({ productId, message })),
  exchangeState: (id: string, status: Exclude<ExchangeStatus, 'PENDING'>) => api<Exchange>(`/exchanges/${id}`, jsonBody({ status }, 'PATCH')),
  report: (target: { productId?: string; userId?: string }, reason: ReportReason, description: string) => api<Report>('/reports', jsonBody({ ...target, reason, description })),
  stats: () => api<{ users: number; listings: number; pendingListings: number; orders: number; pendingReports: number }>('/admin/stats'),
  listings: (page: number, status = '') => api<Page<ApiProduct>>(`/admin/products?page=${page}&limit=20${status ? `&status=${status}` : ''}`),
  users: (page: number, search = '') => api<Page<User & { suspended: boolean }>>(`/admin/users?page=${page}&limit=20&search=${encodeURIComponent(search)}`),
  reports: (page: number) => api<Page<Report>>(`/admin/reports?page=${page}&limit=20`),
  categories: () => api<(Category & { hidden: boolean; sortOrder: number })[]>('/admin/categories'),
  moderate: (id: string, status: 'ACTIVE' | 'REJECTED' | 'HIDDEN', reason?: string) => api(`/admin/products/${id}`, jsonBody({ status, reason }, 'PATCH')),
  suspend: (id: string, suspended: boolean, reason?: string) => api(`/admin/users/${id}`, jsonBody({ suspended, ...(reason ? { reason } : {}) }, 'PATCH')),
  review: (id: string, status: 'PROCESSING' | 'REVIEWED' | 'IGNORED') => api(`/admin/reports/${id}`, jsonBody({ status }, 'PATCH')),
  saveCategory: (values: { name: string; slug: string; sortOrder?: number }, id?: string) => api<Category>(id ? `/admin/categories/${id}` : '/admin/categories', jsonBody(values, id ? 'PATCH' : 'POST')),
  hideCategory: (id: string, hidden: boolean) => api(`/admin/categories/${id}`, jsonBody({ hidden }, 'PATCH')),
};
