import { Link, useLocation } from "react-router";
import { authLink } from '../../../lib/authRedirect';
import { useDemo } from "../../../context/DemoContext";
import { AuthCard } from "../../../components/auth/AuthCard";
import { GoogleButton } from "../../../components/auth/GoogleButton";
import { PasswordField } from "../../../components/auth/PasswordField";
import { EmailDivider } from "../../../components/auth/EmailDivider";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { Button } from "../../../components/ui/button";

export function LoginSection() {
  const { search } = useLocation();
  const { login, pending, authError } = useDemo();
  return (
    <AuthCard
      title="Chào mừng trở lại"
      description="Đăng nhập để tiếp tục cùng Mamihub."
      mode="login"
    >
      <GoogleButton />
      <EmailDivider />
      {authError && <p role="alert" className="mb-4 text-sm text-danger">{authError}</p>}
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void login(String(form.get("email") ?? ""), undefined, String(form.get("password") ?? ""));
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="login-email" className="text-sm">
            Email
          </Label>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="ban@gmail.com"
            className="h-12 rounded-xl text-base md:text-base placeholder:text-outline shadow-none"
          />
        </div>
        <PasswordField id="login-password" />
        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-primary hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>
        <Button
          type="submit"
          disabled={pending}
          className="h-12 w-full rounded-xl text-sm font-semibold"
        >
          Đăng nhập
        </Button>
      </form>
      <Link to={authLink('/verify-otp', search)} className="mt-4 block text-center text-sm text-primary hover:underline">Xác minh email hoặc gửi lại mã</Link>
      <p className="mt-6 text-center text-sm leading-6 text-on-surface-variant">
        Chưa có tài khoản?{" "}
        <Link
          to={authLink('/register', search)}
          className="font-semibold text-primary hover:underline"
        >
          Đăng ký
        </Link>
      </p>
    </AuthCard>
  );
}
