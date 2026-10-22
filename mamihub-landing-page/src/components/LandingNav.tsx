import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { marketplaceUrl } from "../config";
import { ArrowUpRight, Menu, X } from "lucide-react";
interface LandingNavProps {
  onOpenDownloadModal?: () => void;
  onOpenFeedbackModal?: () => void;
}
const links = [
  { href: "#story", label: "Về Mamihub" },
  { href: "#showroom", label: "Đồ cho bé" },
  { href: "#how-it-works", label: "Cách hoạt động" },
];
export function LandingNav({
  onOpenDownloadModal,
  onOpenFeedbackModal,
}: LandingNavProps) {
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const closeOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      )
        setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOutside);
    const desktop = window.matchMedia("(min-width: 1080px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOutside);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);
  return (
    <header ref={headerRef} className="landing-header">
      <div className="landing-container nav-bar">
        <a
          href="#main-content"
          aria-label="Mamihub — về đầu trang"
          className="brand-logo"
        >
          <BrandLogo />
        </a>
        <nav aria-label="Điều hướng chính" className="desktop-nav">
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="nav-actions">
          <a className="nav-marketplace" href={marketplaceUrl}>
            Vào chợ Mamihub <ArrowUpRight size={15} />
          </a>
          <button
            className="button-primary nav-download"
            onClick={onOpenDownloadModal}
          >
            Tải ứng dụng <ArrowUpRight size={16} />
          </button>
          <button
            ref={toggleRef}
            className="menu-toggle"
            aria-label={open ? "Đóng menu" : "Mở menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Điều hướng trên điện thoại"
          className="mobile-nav"
        >
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
              <ArrowUpRight size={16} />
            </a>
          ))}
          <a href={marketplaceUrl}>
            Vào chợ Mamihub <ArrowUpRight size={16} />
          </a>
          <button
            onClick={() => {
              setOpen(false);
              onOpenFeedbackModal?.();
            }}
          >
            Góp ý cùng tụi mình
          </button>
        </nav>
      )}
    </header>
  );
}
