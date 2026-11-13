import { Icon } from "./Icon";
import { isNativeApp } from "../../lib/platform";

export function AuthFooter() {
  if (isNativeApp) return null;
  return (
    <footer className="w-full bg-surface-container-low shadow-[0_-2px_12px_rgba(241,120,153,0.04)]">
      <div className="max-w-7xl mx-auto px-margin py-space-lg flex flex-col md:flex-row items-center justify-between gap-space-md text-center md:text-left">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-space-md text-on-surface-variant font-label-sm text-label-sm">
          <span className="flex items-center gap-space-xs">
            <Icon name="support_agent" className="text-primary text-[18px]" />
            {"Cộng đồng mua bán đồ mẹ & bé"}
            <strong className="text-on-surface font-label-md text-label-md">
              {"MamiHub"}
            </strong>
          </span>
          <span className="hidden md:inline text-outline-variant">{"•"}</span>
          <span>{"Tin đăng được admin xét duyệt"}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-space-md text-on-surface-variant font-label-sm text-label-sm">
          <a className="hover:text-primary transition-colors" href="/help#account">
            {"Hướng dẫn tài khoản"}
          </a>
          <span className="text-outline-variant">{"•"}</span>
          <a className="hover:text-primary transition-colors" href="/help#reports">
            {"Báo cáo nội dung"}
          </a>
          <span className="text-outline-variant">{"•"}</span>
          <a className="hover:text-primary transition-colors" href="/help#buy">
            {"Hướng dẫn mua hàng"}
          </a>
          <span className="text-outline-variant">{"•"}</span>
          <span>© {new Date().getFullYear()} MamiHub</span>
        </div>
      </div>
    </footer>
  );
}
