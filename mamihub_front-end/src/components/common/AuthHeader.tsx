import { Icon } from "./Icon";
import { Link } from "react-router";

export function AuthHeader() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface/85 backdrop-blur-md shadow-[0_1px_8px_rgba(241,120,153,0.06)]">
      <div className="h-16 max-w-7xl mx-auto px-margin flex items-center justify-between">
        <div className="flex items-center gap-space-md">
          <Link
            className="flex items-center gap-space-sm"
            data-path="login"
            to="/"
          >
            <img
              alt='A warm, loving, minimalist modern vector logo for a mother and baby marketplace named "Mamihub". Features a gentle continuous-line or soft geometric silhouette of a mother holding a swaddled infant with a soft heart accent in warm pastel pink #F17899 and soft peach #F6CFB8. Clean, modern, trustworthy, premium aesthetic on a transparent background with legible typographic wordmark &#x27;Mamihub&#x27;.. Design context: - Primary color: #f17899
- Font: plusJakartaSans
- Mode: light
- Roundness: rounded-md
. The logo should be visually consistent with these brand tokens.'
              className="h-8 w-auto object-contain"
              src="/assets/images/42ffde0883eb0af4.jpg"
            />
            <span className="font-headline-md text-headline-md text-primary tracking-tight">
              {"Mamihub"}
            </span>
          </Link>
          <nav
            className="hidden sm:flex items-center gap-space-md ml-space-md"
            data-active-classes="text-primary font-label-md"
          >
            <Link
              aria-current="page"
              className="transition-colors text-primary font-label-md"
              data-path="login"
              to="/login"
            >
              {"Đăng nhập"}
            </Link>
            <Link
              className="text-on-surface-variant font-label-md text-label-md hover:text-primary transition-colors"
              data-path="register"
              to="/register"
            >
              {"Đăng ký"}
            </Link>
            <Link
              className="text-on-surface-variant font-label-md text-label-md hover:text-primary transition-colors"
              data-path="onboarding"
              to="/profile"
            >
              {"Hồ sơ Mẹ & Bé"}
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-space-md">
          <div className="flex items-center gap-space-xs px-space-md py-space-xs rounded-full bg-secondary-container/60 text-on-secondary-container text-label-sm font-label-sm shadow-[0_2px_8px_rgba(241,120,153,0.08)]">
            <Icon name="verified_user" className="text-primary text-[16px]" />
            <span className="hidden md:inline font-label-sm text-label-sm">
              {"Cổng bảo mật Mamihub 256-bit"}
            </span>
            <span className="md:hidden font-label-sm text-label-sm">
              {"Mamihub Safe"}
            </span>
          </div>
          <img
            alt="Profile"
            className="w-8 h-8 rounded-full object-cover shadow-[0_2px_6px_rgba(241,120,153,0.15)]"
            src="/assets/images/9d2f6acaa03ca3e3.jpg"
          />
        </div>
      </div>
    </header>
  );
}
