import { Component, type ReactNode } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export class PageLoadBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    toast.error("Không tải được giao diện", {
      id: "page-load-error",
      description: "Mẹ kiểm tra kết nối rồi thử tải lại nhé.",
    });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="flex min-h-[75vh] flex-col items-center justify-center px-6 pt-32 text-center">
        <WifiOff
          className="mb-5 size-10 text-on-surface-variant"
          aria-hidden="true"
        />
        <h1 className="text-2xl font-semibold text-on-surface">
          Chưa tải được trang
        </h1>
        <p className="mt-3 max-w-sm text-sm text-on-surface-variant">
          Mẹ kiểm tra kết nối mạng rồi thử lại nhé.
        </p>
        <Button className="mt-6" onClick={() => window.location.reload()}>
          <RefreshCw aria-hidden="true" /> Tải lại trang
        </Button>
      </main>
    );
  }
}
