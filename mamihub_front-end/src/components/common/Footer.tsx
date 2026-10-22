import { FREE_EXCHANGE_ENABLED } from '../../lib/features';
import { Link } from 'react-router';
import { Icon } from './Icon';
import { SupportEmailLink } from './SupportEmailLink';

const navigationGroups = [
  { title: 'Khám phá', links: [
    ['Tất cả sản phẩm', '/products'],
    ['Cho tặng 0đ', '/products?listingType=FREE_EXCHANGE'],
    ['Yêu thích', '/favorites'],
    ['Đơn hàng của tôi', '/orders'],
  ] },
  { title: 'Dành cho người đăng tin', links: [
    ['Đăng tin mới', '/listings/new'],
    ['Quản lý tin đăng', '/listings'],
    ['Yêu cầu nhận đồ', '/exchanges'],
    ['Hướng dẫn đăng bán', '/help#sell'],
  ] },
  { title: 'Hướng dẫn', links: [
    ['Giới thiệu MamiHub', '/about'],
    ['Câu hỏi thường gặp', '/faq'],
    ['Mua hàng và COD', '/help#buy'],
    ['Cho tặng 0đ', '/help#free'],
    ['Báo cáo và giao nhận an toàn', '/help#reports'],
    ['Tài khoản và mật khẩu', '/help#account'],
  ] },
] as const;

const visibleNavigationGroups = navigationGroups.map(group => ({ ...group, links: group.links.filter(([, href]) => FREE_EXCHANGE_ENABLED || !['/products?listingType=FREE_EXCHANGE', '/exchanges', '/help#free'].includes(href)) }));

// Only public HTTP(S) destinations or same-origin paths are allowed.
function publicUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const url = value.trim();
  if (/^\/(?![/\\])/.test(url) && !/[\\\s]/.test(url)) return url;
  try {
    const parsed = new URL(url);
    if (['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password) return parsed.href;
  } catch { /* An invalid or missing destination stays unavailable. */ }
  return undefined;
}

// The installed Lucide version has no brand logos; these small SVGs stay local.
const socialChannels = [
  { name: 'Facebook', href: publicUrl(import.meta.env.VITE_FACEBOOK_URL), path: 'M14 21v-8h3l.5-4H14V7c0-1.2.4-2 2-2h2V1.5c-.6-.1-1.8-.3-3-.3-3 0-5 1.8-5 5.1V9H7v4h3v8z' },
  { name: 'Instagram', href: publicUrl(import.meta.env.VITE_INSTAGRAM_URL), path: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.5-3.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2z' },
  { name: 'TikTok', href: publicUrl(import.meta.env.VITE_TIKTOK_URL), path: 'M14 2h3c.3 2.5 1.7 4 4 4.3v3a9 9 0 0 1-4-1.3v8a6 6 0 1 1-6-6v3a3 3 0 1 0 3 3V2z' },
];
const legalLinks = [
  { label: 'Điều khoản sử dụng', href: publicUrl(import.meta.env.VITE_TERMS_URL) },
  { label: 'Chính sách riêng tư', href: publicUrl(import.meta.env.VITE_PRIVACY_URL) },
  { label: 'Liên hệ', href: publicUrl(import.meta.env.VITE_CONTACT_URL) },
];
const linkStyle = 'inline-flex min-h-6 rounded-sm transition-colors duration-200 hover:text-action-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transition-none';
const socialStyle = 'inline-flex size-9 items-center justify-center rounded-[10px] border border-secondary-container bg-surface text-secondary transition-colors duration-200 hover:border-primary-container hover:bg-surface-container-low hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transition-none';

export function Footer() {
  return (
    <footer className="mt-space-xl w-full border-t border-secondary-container bg-linear-to-b from-[#FFF9FB] to-[#FFF5F8] font-sans text-on-surface">
      <div className="mx-auto max-w-[1320px] px-4 pb-6 pt-10 md:px-6 md:pt-12 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-[1.35fr_0.85fr_1fr_1fr] lg:gap-x-10">
          <div className="col-span-2 min-w-0 md:col-span-1">
            <p className="font-display text-3xl font-semibold leading-none tracking-tight text-primary">MamiHub</p>
            <p className="mt-3 max-w-72 text-sm leading-6 text-secondary">
              Cộng đồng mua bán và chia sẻ đồ dùng cho mẹ và bé.
            </p>
            <p className="mt-2 text-[13px] leading-5 text-secondary">Mua bán · Chia sẻ · Kết nối</p>
            <p className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-secondary-container bg-surface px-3 py-2 text-[13px] font-medium leading-5 text-secondary">
              <Icon name="favorite" className="shrink-0 text-[18px] text-primary-container" />
              <span className="min-w-0">Trao đồ cũ · Gửi yêu thương</span>
            </p>
            <div className="mt-3 flex gap-2" role="group" aria-label="Mạng xã hội MamiHub">
              {socialChannels.map(({ name, href, path }) => {
                const iconColor = name === 'Facebook' ? 'text-[#1877F2]' : name === 'Instagram' ? 'text-[#C13584]' : 'text-black';
                const glyph = <svg viewBox="0 0 24 24" className={`size-4 ${iconColor}`} fill="currentColor" aria-hidden="true" focusable="false"><path d={path} /></svg>;
                return href ? (
                  <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${name} MamiHub (mở trong tab mới)`} className={socialStyle}>{glyph}</a>
                ) : (
                  <button key={name} type="button" disabled aria-label={`${name} MamiHub — chưa có đường dẫn`} title="Chưa có đường dẫn chính thức" className="inline-flex size-9 cursor-not-allowed items-center justify-center rounded-[10px] border border-secondary-container bg-surface text-secondary">{glyph}</button>
                );
              })}
            </div>
          </div>
          {visibleNavigationGroups.map(({ title, links }) => (
            <nav key={title} aria-label={title} className={title === 'Hướng dẫn' ? 'col-span-2 min-w-0 md:col-span-1' : 'min-w-0'}>
              <h2 className="mb-3 text-sm font-semibold leading-6">{title}</h2>
              <ul className={title === 'Hướng dẫn' ? 'grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm leading-6 text-secondary md:block md:space-y-2.5' : 'space-y-2.5 text-sm leading-6 text-secondary'}>
                {links.map(([label, to]) => (
                  <li key={to}><Link to={to} className={linkStyle}>{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t border-secondary-container pt-5 text-[13px] leading-5 text-secondary md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} MamiHub</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2" role="group" aria-label="Thông tin pháp lý và liên hệ">
            <SupportEmailLink email={import.meta.env.VITE_SUPPORT_EMAIL} compact className={linkStyle} />
            {legalLinks.map(({ label, href }) => href ? (
              href.startsWith('/') ? <Link key={label} to={href} className={linkStyle}>{label}</Link> : <a key={label} href={href} className={linkStyle}>{label}</a>
            ) : (
              <span key={label} aria-disabled="true" title="Chưa có đường dẫn chính thức">{label}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
