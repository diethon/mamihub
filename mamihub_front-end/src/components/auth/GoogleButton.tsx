import { useDemo } from "../../context/DemoContext";
import { Button } from "../ui/button";
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { toast } from 'sonner';
import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { LoaderCircle } from 'lucide-react';
import { nativeGoogleCredential } from '../../lib/nativeGoogle';

export function GoogleButton() {
  const { loginGoogle } = useDemo();
  const [pending, setPending] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const native = Capacitor.isNativePlatform();
  async function signInNative() {
    if (!clientId || pending) return;
    setPending(true);
    try { await loginGoogle(await nativeGoogleCredential(clientId)); }
    catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
      if (!['USER_CANCELLED', 'CANCELED', 'CANCELLED'].includes(String(code))) {
        toast.error('Không thể đăng nhập Google. Vui lòng thử lại hoặc đăng nhập bằng email.');
      }
    } finally { setPending(false); }
  }
  if (clientId && !native) return <GoogleOAuthProvider clientId={clientId}><div className="flex justify-center"><GoogleLogin onSuccess={response => { if (response.credential) void loginGoogle(response.credential); }} onError={() => { toast.error('Không thể đăng nhập Google.'); }} text="continue_with" shape="pill" size="large" /></div></GoogleOAuthProvider>;
  return (
    <Button
      variant="outline"
      type="button"
      className="h-12 w-full gap-3 rounded-xl border-border text-sm text-on-surface hover:bg-surface-container-low"
      disabled={!clientId || pending}
      aria-busy={pending}
      onClick={() => { void signInNative(); }}
      title={!clientId ? 'Chưa cấu hình Google Client ID' : undefined}
    >
      {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> : <svg
        className="size-5"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
          fill="#4285F4"
        />
        <path
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"
          fill="#34A853"
        />
        <path
          d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.16 0 9.98 0 12s.45 3.84 1.24 5.42l4.04-3.15z"
          fill="#FBBC05"
        />
        <path
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
          fill="#EA4335"
        />
      </svg>}
      Tiếp tục với Google
    </Button>
  );
}
