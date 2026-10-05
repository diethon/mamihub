import type { ReactNode } from "react";
import { ArrowLeft, Heart } from "lucide-react";
import { Link } from "react-router";

export function AccountShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col bg-background font-sans text-on-surface">
      <header className="border-b border-border/70">
        <div className="mx-auto flex h-18 max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-primary"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-accent">
              <Heart className="size-5" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="font-display text-[22px] font-semibold">
              Mamihub
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 text-sm text-on-surface-variant hover:text-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Trang chủ
          </Link>
        </div>
      </header>
      {children}
      <footer className="px-5 py-5 text-center text-xs leading-5 text-on-surface-variant">
        © {new Date().getFullYear()} Mamihub
      </footer>
    </div>
  );
}
