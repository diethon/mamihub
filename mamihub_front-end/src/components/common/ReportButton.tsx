import { useState } from 'react';
import { Flag } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { management } from '../../api/management.api';
import { useDemo } from '../../context/DemoContext';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
const reasons = ['SCAM', 'SPAM', 'PROHIBITED_PRODUCT', 'MISLEADING_INFORMATION', 'INAPPROPRIATE_CONTENT', 'OTHER'] as const;
const schema = z.object({ reason: z.enum(reasons), description: z.string().trim().max(2000) });
export function ReportButton({ productId, userId }: { productId?: string; userId?: string }) {
  const { requireSession } = useDemo();
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { reason: 'OTHER', description: '' } });
  const mutation = useMutation({ mutationFn: (values: z.infer<typeof schema>) => management.report({ productId, userId }, values.reason, values.description), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['admin', 'reports'] }); toast.success('Đã gửi báo cáo cho quản trị viên.'); setOpen(false); form.reset(); }, onError: error => { toast.error(error.message); } });
  return <><Button variant="ghost" className="px-2 text-secondary hover:text-danger" onClick={() => { if (requireSession()) setOpen(true); }}><Flag size={14} aria-hidden="true" />Báo cáo {productId ? 'tin đăng' : 'người dùng'}</Button><Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Gửi báo cáo</DialogTitle><DialogDescription>Báo cáo sẽ được quản trị viên xem xét.</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={form.handleSubmit(values => mutation.mutate(values))}><div className="space-y-2"><Label htmlFor="report-reason">Lý do</Label><select id="report-reason" {...form.register('reason')} className="w-full rounded-xl p-3 bg-surface-container-low">{reasons.map(reason => <option key={reason}>{reason}</option>)}</select></div><div className="space-y-2"><Label htmlFor="report-description">Mô tả</Label><Input id="report-description" {...form.register('description')} /><p role="alert" className="text-sm text-danger">{form.formState.errors.description?.message}</p></div><Button disabled={mutation.isPending} type="submit">{mutation.isPending ? 'Đang gửi...' : 'Gửi báo cáo'}</Button></form></DialogContent></Dialog></>;
}
