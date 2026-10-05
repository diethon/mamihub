import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { cn } from "@/lib/utils";

export function PasswordField({
  id,
  newPassword = false,
  label = "Mật khẩu",
  error,
  hint,
  reserveMessageSpace = false,
  ...inputProps
}: {
  id: string;
  newPassword?: boolean;
  label?: string;
  error?: string;
  hint?: string;
  reserveMessageSpace?: boolean;
} & Omit<ComponentProps<typeof Input>, "id" | "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={newPassword ? "new-password" : "current-password"}
          required
          minLength={newPassword ? 8 : undefined}
          placeholder={newPassword ? "Ít nhất 8 ký tự" : "Nhập mật khẩu"}
          className="h-12 rounded-xl pr-12 text-base md:text-base placeholder:text-outline shadow-none"
          {...inputProps}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
        />
        <button
          type="button"
          aria-label={
            visible
              ? `Ẩn ${label.toLowerCase()}`
              : `Hiện ${label.toLowerCase()}`
          }
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
          className="absolute right-1 top-1 flex size-10 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
        >
          {visible ? (
            <EyeOff className="size-[18px]" aria-hidden="true" />
          ) : (
            <Eye className="size-[18px]" aria-hidden="true" />
          )}
        </button>
      </div>
      {error || hint || reserveMessageSpace ? (
        <p
          id={error ? `${id}-error` : `${id}-hint`}
          role={error ? "alert" : undefined}
          aria-hidden={!error && !hint ? true : undefined}
          className={cn(
            "text-sm leading-5",
            error ? "text-destructive" : "text-on-surface-variant",
            reserveMessageSpace && "min-h-10 sm:min-h-5",
          )}
        >
          {error ?? hint}
        </p>
      ) : null}
    </div>
  );
}
