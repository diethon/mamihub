import { useState } from 'react';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, X, Eye, EyeOff } from 'lucide-react';
import { adminApi, type AdminListing } from '../../../api/admin.api';
import { Button } from '../../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { AdminConfirmDialog } from './AdminUi';
import { useAdminAction } from '../useAdminAction';
const rejectSchema = z.object({ reason: z.string().min(1, 'Chọn lý do từ chối.'), note: z.string().max(700, 'Ghi chú tối đa 700 ký tự.') });
const reasons = ['Nội dung không phù hợp', 'Sản phẩm bị cấm', 'Sai danh mục', 'Thông tin không đầy đủ', 'Hình ảnh không phù hợp', 'Khác'];
export function AdminModerationActions({ listing, compact = false }: { listing: Pick<AdminListing, 'id' | 'status' | 'name'>; compact?: boolean }) {
  const [rejectOpen, setRejectOpen] = useState(false); const [hideOpen, setHideOpen] = useState(false);
  const form = useForm({ resolver: zodResolver(rejectSchema), defaultValues: { reason: '', note: '' } });
  const action = useAdminAction(() => { setRejectOpen(false); setHideOpen(false); form.reset(); }, rejectOpen ? 'Đã từ chối tin đăng.' : hideOpen ? 'Đã ẩn tin đăng.' : 'Đã duyệt tin đăng.');
  return <><div className={`flex ${compact ? 'flex-nowrap' : 'flex-wrap'} gap-2`}><Button asChild variant="outline" size="sm" aria-label={`Xem tin ${listing.name}`}><Link to={`/admin/listings/${listing.id}`}><Eye />{!compact && 'Xem'}</Link></Button>{listing.status === 'PENDING' && <><Button size="sm" disabled={action.isPending} aria-label={`Duyệt tin ${listing.name}`} onClick={() => action.mutate(() => adminApi.moderate(listing.id, 'ACTIVE'))}><Check />{!compact && 'Duyệt tin'}</Button><Button size="sm" variant="outline" className="text-error" disabled={action.isPending} aria-label={`Từ chối tin ${listing.name}`} onClick={() => setRejectOpen(true)}><X />{!compact && 'Từ chối'}</Button></>}{['ACTIVE', 'PENDING'].includes(listing.status) && <Button size="sm" variant="outline" disabled={action.isPending} aria-label={`Ẩn tin ${listing.name}`} title="Ẩn tin" onClick={() => setHideOpen(true)}><EyeOff />{!compact && 'Ẩn tin'}</Button>}</div>
    <Dialog open={rejectOpen} onOpenChange={value => { if (!action.isPending) setRejectOpen(value); }}><DialogContent><DialogHeader><DialogTitle>Từ chối tin đăng</DialogTitle><DialogDescription>Ghi rõ lý do để người bán có thể sửa và gửi duyệt lại.</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={form.handleSubmit(values => { if (values.reason === 'Khác' && !values.note.trim()) { form.setError('note', { message: 'Nhập ghi chú cho lý do khác.' }); return; } action.mutate(() => adminApi.moderate(listing.id, 'REJECTED', `${values.reason}${values.note.trim() ? ': ' + values.note.trim() : ''}`)); })}><div className="space-y-2"><Label htmlFor={`reject-reason-${listing.id}`}>Lý do</Label><select id={`reject-reason-${listing.id}`} className="admin-filter w-full" {...form.register('reason')}><option value="">Chọn lý do</option>{reasons.map(reason => <option key={reason}>{reason}</option>)}</select><p className="text-sm text-error" role="alert">{form.formState.errors.reason?.message}</p></div><div className="space-y-2"><Label htmlFor={`reject-note-${listing.id}`}>Ghi chú bổ sung</Label><textarea rows={4} className="w-full rounded-lg border border-border p-3 text-sm focus-visible:outline-2 focus-visible:outline-action" id={`reject-note-${listing.id}`} {...form.register('note')} /><p className="text-sm text-error" role="alert">{form.formState.errors.note?.message}</p></div><div className="flex justify-end gap-3"><Button type="button" variant="outline" disabled={action.isPending} onClick={() => setRejectOpen(false)}>Hủy</Button><Button type="submit" variant="destructive" disabled={action.isPending}>Từ chối tin</Button></div></form></DialogContent></Dialog>
    <AdminConfirmDialog open={hideOpen} onClose={() => setHideOpen(false)} title="Ẩn tin đăng?" description="Tin sẽ không còn hiển thị trên marketplace. Các yêu cầu trao đổi đang mở của tin này sẽ bị từ chối." pending={action.isPending} onConfirm={() => action.mutate(() => adminApi.moderate(listing.id, 'HIDDEN'))} />
  </>;
}
