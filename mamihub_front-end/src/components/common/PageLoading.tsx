import { Heart, LoaderCircle, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type ScreenKind = "marketplace" | "auth" | "account";

export function PageLoading({ kind = "marketplace" }: { kind?: ScreenKind }) {
  const marketplace = kind === "marketplace";
  return (
    <main
      aria-busy="true"
      data-testid="page-loading"
      className={cn(
        "w-full min-h-[70vh] px-6 pb-12",
        marketplace ? "pt-40 sm:pt-36" : kind === "auth" ? "pt-28" : "pt-8",
      )}
    >
      <div className="mx-auto max-w-[1200px]">
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center py-10 text-center"
        >
          <div className="relative mb-5 flex size-16 items-center justify-center rounded-2xl bg-accent text-primary">
            <Heart className="size-7" strokeWidth={1.8} aria-hidden="true" />
            <LoaderCircle
              className="absolute -right-2 -bottom-2 size-7 animate-spin rounded-full bg-background p-1 motion-reduce:animate-none"
              aria-hidden="true"
            />
          </div>
          <p className="font-display text-2xl font-semibold text-on-surface">
            Mamihub
          </p>
          <p className="mt-1 text-sm text-on-surface-variant">
            Đang tải giao diện, mẹ chờ một chút nhé…
          </p>
        </div>
        <div
          aria-hidden="true"
          className={cn("mx-auto", !marketplace && "max-w-md")}
        >
          <Skeleton
            className={cn(
              "w-full rounded-2xl",
              marketplace ? "h-32 sm:h-44" : "h-12",
            )}
          />
          {marketplace ? (
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {["first", "second", "third", "fourth"].map((id) => (
                <div key={id} className="rounded-xl border border-border p-3">
                  <Skeleton className="aspect-square w-full rounded-lg" />
                  <Skeleton className="mt-4 h-4 w-4/5" />
                  <Skeleton className="mt-2 h-4 w-3/5" />
                  <Skeleton className="mt-4 h-5 w-2/5" />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 flex flex-col gap-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="mt-2 h-12 w-full rounded-xl" />
            </div>
          )}
        </div>
        <p
          aria-hidden="true"
          className="mt-8 flex items-center justify-center gap-2 text-xs text-on-surface-variant"
        >
          <ShieldCheck className="size-4 text-primary" /> Đồng hành cùng mẹ và
          bé
        </p>
      </div>
    </main>
  );
}
