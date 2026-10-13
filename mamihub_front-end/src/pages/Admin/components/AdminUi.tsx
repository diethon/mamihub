import { useState, type ReactNode } from 'react';
import { Inbox, LoaderCircle, TriangleAlert, type LucideIcon } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../../components/ui/dialog';
import { Skeleton } from '../../../components/ui/skeleton';

export function AdminPageHeader({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1><p className="mt-2 text-sm leading-6 text-secondary">{description}</p></div>{children}</div>;
}
export function AdminStatCard({ label, value, icon: Icon, tone = 'text-secondary' }: { label: string; value?: number; icon: LucideIcon; tone?: string }) {
  return <div className="admin-card p-4"><div className="flex items-center justify-between gap-2"><p className="text-sm text-secondary">{label}</p><Icon className={`size-5 ${tone}`} aria-hidden="true" /></div>{value === undefined ? <Skeleton className="mt-4 h-8 w-20" /> : <p className="mt-3 text-2xl font-semibold tabular-nums">{value.toLocaleString('vi-VN')}</p>}</div>;
}
export function AdminStatusBadge({ status, label }: { status: string; label?: string }) {
  const labels: Record<string, string> = { PENDING: 'Chờ duyệt', ACTIVE: 'Đã duyệt', REJECTED: 'Từ chối', HIDDEN: 'Đã ẩn', SOLD: 'Đã bán', RESERVED: 'Đang giao dịch', DRAFT: 'Bản nháp', PROCESSING: 'Chờ người bán xác nhận', PREPARING: 'Đang chuẩn bị hàng', SHIPPING: 'Đang giao hàng', RETURN_REQUESTED: 'Chờ nhận lại hàng', PARTIALLY_COMPLETED: 'Hoàn tất một phần', DELIVERED: 'Đã giao', CANCELLED: 'Đã hủy', REVIEWED: 'Đã xử lý', IGNORED: 'Bỏ qua' };
  const tone = status === 'PENDING' ? 'bg-amber-50 text-amber-700' : ['ACTIVE', 'DELIVERED', 'REVIEWED'].includes(status) ? 'bg-green-50 text-green-700' : ['REJECTED', 'CANCELLED', 'DISABLED'].includes(status) ? 'bg-red-50 text-red-700' : ['PROCESSING', 'SCHEDULED'].includes(status) ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600';
  return <span className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${tone}`}>{label ?? labels[status] ?? 'Chưa xác định'}</span>;
}
export function AdminEmptyState({ title = 'Chưa có dữ liệu', description = 'Thử điều chỉnh bộ lọc hoặc quay lại sau.' }: { title?: string; description?: string }) {
  return <div role="status" className="flex flex-col items-center gap-2 px-6 py-12 text-center"><Inbox className="mb-2 size-9 text-slate-400" aria-hidden="true" /><p className="font-medium">{title}</p><p className="max-w-md text-sm text-secondary">{description}</p></div>;
}
export function AdminLoading() { return <div role="status" aria-label="Đang tải dữ liệu quản trị" className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-24 w-full" /><Skeleton className="h-64 w-full" /></div>; }
export function AdminError({ retry }: { retry: () => void }) { return <div role="alert" className="admin-card space-y-3 p-6"><TriangleAlert className="size-6 text-error" /><p>Không thể tải dữ liệu quản trị. Vui lòng thử lại.</p><Button variant="outline" onClick={retry}>Thử lại</Button></div>; }
export function AdminDataTable({ headers, children, empty }: { headers: string[]; children: ReactNode; empty?: boolean }) {
  return <div className="admin-card overflow-hidden"><div className="overflow-x-auto"><table className="admin-table"><thead><tr>{headers.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{children}</tbody></table></div>{empty && <AdminEmptyState />}</div>;
}
export function AdminPagination({ page, total, onPage, limit = 20 }: { page: number; total: number; onPage: (page: number) => void; limit?: number }) {
  return <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-secondary"><span>{total.toLocaleString('vi-VN')} kết quả · Trang {page}/{Math.max(1, Math.ceil(total / limit))}</span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Trước</Button><Button variant="outline" size="sm" disabled={page * limit >= total} onClick={() => onPage(page + 1)}>Sau</Button></div></div>;
}
export function AdminTabs({ items, value, onChange }: { items: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return <div role="group" aria-label="Lọc theo trạng thái" className="mb-4 flex flex-wrap gap-1 border-b border-[var(--admin-border)]">{items.map(item => <button key={item.value} type="button" aria-pressed={value === item.value} onClick={() => onChange(item.value)} className={`min-h-11 border-b-2 px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-action ${value === item.value ? 'border-action font-semibold text-action' : 'border-transparent text-secondary hover:text-on-surface'}`}>{item.label}</button>)}</div>;
}
export function AdminConfirmDialog({ open, onClose, title, description, pending, onConfirm, requireReason = false }: { open: boolean; onClose: () => void; title: string; description: string; pending: boolean; onConfirm: (reason?: string) => void; requireReason?: boolean }) {
  const [reason, setReason] = useState('');
  const close = () => { setReason(''); onClose(); };
  return <Dialog open={open} onOpenChange={value => { if (!value && !pending) close(); }}><DialogContent><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>{requireReason && <label className="space-y-2 text-sm">Lý do quản trị<textarea aria-label="Lý do quản trị" maxLength={1000} rows={3} className="w-full rounded-lg border border-border p-3 focus-visible:outline-2 focus-visible:outline-action" value={reason} onChange={event => setReason(event.target.value)} /></label>}<div className="flex justify-end gap-3"><Button variant="outline" disabled={pending} onClick={close}>Hủy</Button><Button variant="destructive" disabled={pending || (requireReason && reason.trim().length < 3)} onClick={() => onConfirm(requireReason ? reason.trim() : undefined)}>{pending && <LoaderCircle className="size-4 animate-spin" />}Xác nhận</Button></div></DialogContent></Dialog>;
}
export function AdminFilters({ children }: { children: ReactNode }) { return <div className="mb-5 flex flex-wrap items-end gap-3">{children}</div>; }
