import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { AuthCard } from '../../../components/auth/AuthCard';
import { PasswordField } from '../../../components/auth/PasswordField';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Button } from '../../../components/ui/button';
import { authApi } from '../../../api/auth.api';
import { authDestination, authLink } from '../../../lib/authRedirect';
import { useDemo } from '../../../context/DemoContext';

export function OtpVerificationSection() {
  const { user } = useDemo();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>();
  const recovery = params.get('recovery') === '1' || location.pathname === '/reset-password';
  const token = params.get('token');
  const [email, setEmail] = useState(params.get('email') ?? '');
  async function submit(form: HTMLFormElement) {
    const values = new FormData(form);
    setPending(true);
    setErrorMessage(undefined);
    try {
      if (recovery) {
        if (!token) throw new Error('Mở liên kết đặt lại mật khẩu trong email.');
        const password = String(values.get('password') ?? '');
        if (password !== values.get('confirmation')) throw new Error('Mật khẩu xác nhận chưa khớp.');
        await authApi.resetPassword(token, password);
        toast.success('Đã đặt lại mật khẩu. Vui lòng đăng nhập lại.');
      } else {
        await authApi.verifyEmail(String(values.get('email') ?? ''), String(values.get('code') ?? ''));
        toast.success('Email đã được xác minh.');
      }
      navigate(authLink('/login', location.search), { replace: true });
    } catch (error) { const message = error instanceof Error ? error.message : 'Không thể xác minh.'; setErrorMessage(message); toast.error(message); }
    finally { setPending(false); }
  }
  if (!recovery && user?.emailVerified) return <Navigate replace to={authDestination(params.get('returnTo'), user.role)} />;
  return <AuthCard title={recovery ? 'Đặt mật khẩu mới' : 'Xác minh email'} description={recovery ? 'Nhập mật khẩu mới cho tài khoản Mamihub.' : 'Email của bạn chưa được xác minh. Nhập mã 6 số đã gửi khi đăng ký hoặc yêu cầu gửi lại mã.'} mode={recovery ? 'recovery' : undefined}>
    {recovery && !token && <p role="alert" className="mb-4 text-danger text-sm">Liên kết thiếu mã đặt lại mật khẩu. <Link to="/forgot-password" className="underline">Yêu cầu liên kết mới</Link>.</p>}
    {errorMessage && <p role="alert" className="mb-4 text-danger text-sm">{errorMessage}{recovery && <> <Link to="/forgot-password" className="underline">Yêu cầu liên kết mới</Link>.</>}</p>}
    <form className="space-y-5" onSubmit={event => { event.preventDefault(); void submit(event.currentTarget); }}>
      {recovery ? <><PasswordField id="reset-password" newPassword /><PasswordField id="reset-confirmation" name="confirmation" label="Xác nhận mật khẩu" newPassword /></> : <>
        <div className="space-y-2"><Label htmlFor="verify-email">Email</Label><Input id="verify-email" name="email" type="email" required value={email} onChange={event => setEmail(event.target.value)} className="h-12 rounded-xl" /></div>
        <div className="space-y-2"><Label htmlFor="email-code">Mã xác minh</Label><Input id="email-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required placeholder="000000" className="h-14 rounded-xl text-center text-2xl md:text-2xl tracking-[0.35em]" /></div>
      </>}
      <Button type="submit" disabled={pending || (recovery && !token)} className="h-12 w-full rounded-xl">{pending ? 'Đang xử lý...' : recovery ? 'Lưu mật khẩu mới' : 'Xác minh email'}</Button>
    </form>
    {!recovery && <Button variant="link" disabled={pending || !email} className="mt-5 w-full" onClick={() => { setPending(true); void authApi.resendVerification(email).then(() => { toast.info('Đã gửi yêu cầu cấp lại mã.'); }).catch(error => { toast.error(error instanceof Error ? error.message : 'Không thể gửi yêu cầu.'); }).finally(() => setPending(false)); }}>Gửi lại mã</Button>}
    <Link to={authLink('/login', location.search)} className="mt-4 flex min-h-11 items-center justify-center text-sm text-primary">Quay lại đăng nhập</Link>
  </AuthCard>;
}
