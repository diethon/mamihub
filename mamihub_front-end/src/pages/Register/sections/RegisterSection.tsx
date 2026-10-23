import { Link, useLocation } from "react-router";
import { authLink } from '../../../lib/authRedirect';
import { useDemo } from "../../../context/DemoContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, type RegisterValues } from "../registerSchema";
import { AuthCard } from "../../../components/auth/AuthCard";
import { GoogleButton } from "../../../components/auth/GoogleButton";
import { PasswordField } from "../../../components/auth/PasswordField";
import { EmailDivider } from "../../../components/auth/EmailDivider";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { Button } from "../../../components/ui/button";

export function RegisterSection() {
  const { search } = useLocation();
  const { login } = useDemo();
  const {
    register,
    handleSubmit,
    getFieldState,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });
  return (
    <AuthCard
      title="Tạo tài khoản"
      description="Bắt đầu hành trình cùng MamiHub."
      mode="register"
    >
      <GoogleButton />
      <EmailDivider />
      <form
        className="space-y-4"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          await login(values.email, values.name, values.password);
        })}
      >
        <div className="space-y-2">
          <Label htmlFor="register-name" className="text-sm">
            Họ và tên
          </Label>
          <Input
            id="register-name"
            {...register("name")}
            autoComplete="name"
            required
            placeholder="Nguyễn Thu Hà"
            className="h-12 rounded-xl text-base md:text-base placeholder:text-outline shadow-none"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "register-name-error" : undefined}
          />
          {errors.name && (
            <p
              id="register-name-error"
              role="alert"
              className="text-sm leading-5 text-destructive"
            >
              {errors.name.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-email" className="text-sm">
            Email
          </Label>
          <Input
            id="register-email"
            {...register("email")}
            type="email"
            autoComplete="email"
            required
            placeholder="ban@gmail.com"
            className="h-12 rounded-xl text-base md:text-base placeholder:text-outline shadow-none"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
          />
          {errors.email && (
            <p
              id="register-email-error"
              role="alert"
              className="text-sm leading-5 text-destructive"
            >
              {errors.email.message}
            </p>
          )}
        </div>
        <PasswordField
          id="register-password"
          newPassword
          {...register("password", {
            onChange: () => {
              if (getFieldState("confirmPassword").isTouched) {
                void trigger("confirmPassword");
              }
            },
          })}
          error={errors.password?.message}
        />
        <PasswordField
          id="register-confirm-password"
          label="Xác nhận mật khẩu"
          newPassword
          placeholder="Nhập lại mật khẩu"
          hint="Nhập lại đúng mật khẩu phía trên."
          reserveMessageSpace
          {...register("confirmPassword")}
          error={errors.confirmPassword?.message}
        />
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full rounded-xl text-sm font-semibold"
        >
          Tạo tài khoản
        </Button>
      </form>
      <p className="mt-6 text-center text-sm leading-6 text-on-surface-variant">
        Đã có tài khoản?{" "}
        <Link
          to={authLink('/login', search)}
          className="font-semibold text-primary hover:underline"
        >
          Đăng nhập
        </Link>
      </p>
    </AuthCard>
  );
}
