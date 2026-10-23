import { useState } from 'react';
import { authApi } from '../../api/auth.api';
import { Button } from '../ui/button';

export function CreatePassword({ email }: { email: string | undefined }) {
  const [pending, setPending] = useState(false);
  const [requested, setRequested] = useState(false);
  const [error, setError] = useState<string>();

  async function request() {
    if (!email || pending || requested) return;
    setPending(true);
    setError(undefined);
    try {
      // Reuse the single-use email flow; no password is set by this request.
      await authApi.forgotPassword(email);
      setRequested(true);
    } catch {
      setError('Chưa thể gửi yêu cầu tạo mật khẩu. Vui lòng thử lại.');
    } finally { setPending(false); }
  }

  return <div className="space-y-3">
    <p className="text-sm leading-6 text-secondary">Bạn đang dùng Google và chưa tạo mật khẩu MamiHub. Tạo mật khẩu qua email để có thể đăng nhập bằng cả hai cách.</p>
    <Button type="button" variant="outline" disabled={!email || pending || requested} onClick={() => { void request(); }}>
      {pending ? 'Đang gửi yêu cầu...' : requested ? 'Đã gửi yêu cầu' : 'Tạo mật khẩu'}
    </Button>
    {requested && <p role="status" className="text-sm leading-6 text-secondary">Đã gửi yêu cầu tạo mật khẩu. Hãy kiểm tra email của tài khoản, kể cả thư rác, để mở liên kết tạo mật khẩu.</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}
