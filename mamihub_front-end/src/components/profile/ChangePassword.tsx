import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authApi } from '../../api/auth.api';
import { setSession } from '../../api/client';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
const schema = z.object({ currentPassword: z.string().min(8).max(128), newPassword: z.string().min(8, 'Mật khẩu mới cần ít nhất 8 ký tự').max(128), confirm: z.string() }).refine(v => v.newPassword === v.confirm, { path: ['confirm'], message: 'Mật khẩu xác nhận chưa khớp' }).refine(v => v.currentPassword !== v.newPassword, { path: ['newPassword'], message: 'Mật khẩu mới phải khác mật khẩu hiện tại' });
export function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const queryClient = useQueryClient();
  return <section>
    <Button variant="outline" onClick={() => setOpen(v => !v)} aria-expanded={open}>Đổi mật khẩu</Button>
    {open && <form className="space-y-4 mt-4 max-w-md" onSubmit={form.handleSubmit(async values => { setError(undefined); try { await authApi.changePassword(values.currentPassword, values.newPassword); form.reset();
      setSession(null); queryClient.clear(); toast.success('Đã đổi mật khẩu. Vui lòng đăng nhập lại.');
      // A security boundary gets a fresh document: old router effects cannot override the sign-in destination.
      window.location.replace('/login');
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể đổi mật khẩu.'); } })}>
      <Label className="grid gap-2">Mật khẩu hiện tại<Input type="password" autoComplete="current-password" {...form.register('currentPassword')} /></Label>
      <Label className="grid gap-2">Mật khẩu mới<Input type="password" autoComplete="new-password" {...form.register('newPassword')} /></Label>
      <Label className="grid gap-2">Xác nhận mật khẩu mới<Input type="password" autoComplete="new-password" {...form.register('confirm')} /></Label>
      {Object.values(form.formState.errors).map((e, i) => <p key={i} role="alert" className="text-destructive text-sm">{e.message}</p>)}{error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      <p className="text-xs text-secondary">Sau khi đổi mật khẩu, tất cả phiên đăng nhập sẽ được kết thúc.</p><Button type="submit" disabled={form.formState.isSubmitting}>Lưu mật khẩu mới</Button>
    </form>}
  </section>;
}
