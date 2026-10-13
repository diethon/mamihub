import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '../../api/auth.api';
import { useDemo } from '../../context/DemoContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
const schema = z.object({ current: z.string().min(1, 'Nhập mật khẩu hiện tại.'), next: z.string().min(8, 'Mật khẩu mới từ 8 ký tự.').max(128), confirm: z.string() }).refine(values => values.next === values.confirm, { path: ['confirm'], message: 'Mật khẩu xác nhận không khớp.' });
export function AdminPasswordSection() {
  const { logout } = useDemo(); const form = useForm({ resolver: zodResolver(schema), defaultValues: { current: '', next: '', confirm: '' } });
  const action = useMutation({ mutationFn: (values: { current: string; next: string }) => authApi.changePassword(values.current, values.next), onSuccess: () => { form.reset(); toast.success('Đã đổi mật khẩu. Vui lòng đăng nhập lại.'); logout(); }, onError: () => toast.error('Không thể đổi mật khẩu. Kiểm tra mật khẩu hiện tại hoặc thử lại.') });
  return <section className="admin-card mt-6 max-w-3xl space-y-5 p-6"><h2 className="text-lg font-semibold">Bảo mật</h2><p className="text-sm text-secondary">Đổi mật khẩu và đăng nhập lại để bảo vệ tài khoản.</p><form className="space-y-4" onSubmit={form.handleSubmit(values => action.mutate(values))}>{([{ key: 'current', label: 'Mật khẩu hiện tại' }, { key: 'next', label: 'Mật khẩu mới' }, { key: 'confirm', label: 'Xác nhận mật khẩu mới' }] as const).map(item => <div key={item.key} className="space-y-2"><Label htmlFor={`admin-password-${item.key}`}>{item.label}</Label><Input id={`admin-password-${item.key}`} type="password" autoComplete={item.key === 'current' ? 'current-password' : 'new-password'} {...form.register(item.key)} /><p className="text-sm text-error" role="alert">{form.formState.errors[item.key]?.message}</p></div>)}<Button type="submit" disabled={action.isPending}>Đổi mật khẩu</Button></form><Button variant="outline" onClick={logout}>Đăng xuất phiên hiện tại</Button></section>;
}
