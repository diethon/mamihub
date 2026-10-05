import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { authLink } from '../../lib/authRedirect';
import { Heart, KeyRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthStory } from "./AuthStory";

export function AuthCard({
  title,
  description,
  children,
  mode,
}: {
  title: string;
  description: string;
  children: ReactNode;
  mode?: "login" | "register" | "recovery";
}) {
  const { search } = useLocation();
  return (
    <main
      className={cn(
        "relative flex w-full grow items-start justify-center px-4 py-6 sm:items-center sm:px-6 sm:py-8",
        mode && "isolate bg-surface-container-low/40",
      )}
    >
      {mode && (
        <div
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute -right-20 top-8 size-72 rounded-full border-[50px] border-accent/20 sm:size-96" />
        </div>
      )}
      <div
        className={cn(
          "w-full rounded-3xl border border-border bg-background shadow-sm",
          mode
            ? "grid max-w-[480px] p-2 lg:max-w-[1080px] lg:grid-cols-[0.95fr_1.05fr]"
            : "max-w-[440px] p-6 sm:p-8",
        )}
      >
        <section
          aria-label="Thông tin tài khoản"
          className={cn(
            mode &&
              "px-4 py-5 sm:px-8 sm:py-7 lg:flex lg:flex-col lg:justify-center lg:px-10",
          )}
        >
          {mode && mode !== "recovery" && (
            <nav
              aria-label="Tài khoản"
              className="mb-5 grid grid-cols-2 border-b border-border text-sm font-semibold"
            >
              {(["login", "register"] as const).map((item) => (
                <Link
                  key={item}
                  to={authLink(`/${item}`, search)}
                  aria-current={mode === item ? "page" : undefined}
                  aria-label={
                    item === "login"
                      ? "Chuyển sang đăng nhập"
                      : "Chuyển sang đăng ký"
                  }
                  className={cn(
                    "relative py-3 text-center transition-colors hover:text-primary",
                    mode === item
                      ? "text-primary after:absolute after:inset-x-4 after:bottom-[-1px] after:h-0.5 after:rounded-full after:bg-primary"
                      : "text-on-surface-variant",
                  )}
                >
                  {item === "login" ? "Đăng nhập" : "Đăng ký"}
                </Link>
              ))}
            </nav>
          )}
          {mode === "recovery" && (
            <div className="mb-6">
              <div
                className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-accent/60 text-primary"
                aria-hidden="true"
              >
                <KeyRound className="size-6" strokeWidth={1.8} />
              </div>
              <p className="text-sm font-medium text-primary">
                Khôi phục tài khoản
              </p>
            </div>
          )}
          <div className="relative mb-6">
            {mode && mode !== "recovery" && (
              <div
                className="absolute -right-1 -top-1 flex size-9 items-center justify-center rounded-xl bg-surface-container-low text-primary lg:hidden"
                aria-hidden="true"
              >
                <Heart className="size-5" strokeWidth={1.8} />
              </div>
            )}
            <h1
              className={cn(
                "font-display text-3xl leading-tight font-bold tracking-tight text-on-surface sm:text-4xl",
                mode && mode !== "recovery" && "pr-9 lg:pr-0",
              )}
            >
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-on-surface-variant">
              {description}
            </p>
          </div>
          {children}
        </section>
        {mode && <AuthStory />}
      </div>
    </main>
  );
}
