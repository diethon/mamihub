import { Link, useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthCard } from "../../../components/auth/AuthCard";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { Button } from "../../../components/ui/button";
import { authApi } from '../../../api/auth.api';

const recoverySchema = z.object({
  email: z.string().trim().pipe(z.email("Vui lòng nhập email hợp lệ.")),
});

export function ForgotPasswordSection() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof recoverySchema>>({
    resolver: zodResolver(recoverySchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });
  return (
    <AuthCard
      title="Quên mật khẩu?"
      description="Nhập email đã đăng ký để đặt lại mật khẩu. Tài khoản Google cũng có thể dùng cách này để tạo mật khẩu MamiHub."
      mode="recovery"
    >
      <form
        className="space-y-5"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          try {
            await authApi.forgotPassword(values.email);
            toast.info('Nếu tài khoản hợp lệ, liên kết đặt lại mật khẩu đã được gửi qua email.');
            navigate('/login');
          } catch (error) { toast.error(error instanceof Error ? error.message : 'Không thể gửi yêu cầu.'); }
        })}
      >
        <div className="space-y-2">
          <Label htmlFor="recovery-email" className="text-sm">
            Email
          </Label>
          <Input
            id="recovery-email"
            {...register("email")}
            type="email"
            autoComplete="email"
            required
            placeholder="ban@gmail.com"
            className="h-12 rounded-xl text-base md:text-base placeholder:text-outline shadow-none"
            aria-invalid={Boolean(errors.email)}
            aria-describedby="recovery-email-message"
          />
          <p
            id="recovery-email-message"
            role={errors.email ? "alert" : undefined}
            className={`min-h-10 text-sm leading-5 ${errors.email ? "text-destructive" : "text-on-surface-variant"}`}
          >
            {errors.email?.message ??
              "Dùng email bạn đã đăng ký với MamiHub."}
          </p>
        </div>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full rounded-xl text-sm font-semibold"
        >
          Gửi liên kết đặt lại mật khẩu
        </Button>
      </form>
      <Link
        to="/login"
        className="mt-6 flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Quay lại đăng nhập
      </Link>
    </AuthCard>
  );
}
