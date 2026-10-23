import { ShieldCheck, UserRound } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { Button } from '../ui/button';
import { ChangePassword } from './ChangePassword';
import { CreatePassword } from './CreatePassword';

export function AccountSecurity() {
  const { user } = useDemo();
  return <><div><h1 className="font-display text-3xl font-bold">Cài đặt tài khoản</h1><p className="mt-1 text-sm text-secondary">Thông tin cá nhân và bảo mật của bạn.</p></div>
    <section className="rounded-2xl border border-border bg-white p-6"><div className="flex items-center gap-3"><UserRound size={22} className="text-primary" /><h2 className="text-lg font-semibold">Thông tin cá nhân</h2></div><p className="mt-3 break-all text-sm text-secondary">{user?.email}</p><Button variant="outline" className="mt-4 rounded-xl" data-demo-action="edit-profile">Chỉnh sửa hồ sơ</Button></section>
    <section className="rounded-2xl border border-border bg-white p-6"><div className="mb-3 flex items-center gap-3"><ShieldCheck size={22} className="text-primary" /><h2 className="text-lg font-semibold">Mật khẩu và bảo mật</h2></div>{user?.hasPassword === false ? <CreatePassword key={user.id} email={user.email} /> : <><p className="mb-4 text-sm text-secondary">Cập nhật mật khẩu để bảo vệ tài khoản của bạn.</p><ChangePassword /></>}</section>
  </>;
}
