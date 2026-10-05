import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { UserRound, MapPin, Package, ShoppingBag, Truck, Heart, MessageCircle, ShieldCheck } from 'lucide-react';

const links = [
  { to: '/profile', tab: 'overview', label: 'Hồ sơ của tôi', icon: UserRound },
  { to: '/profile/addresses', tab: 'addresses', label: 'Sổ địa chỉ', icon: MapPin },
  { to: '/profile?tab=selling', tab: 'selling', label: 'Tin của tôi', icon: Package },
  { to: '/profile?tab=bought', tab: 'bought', label: 'Đơn đã mua', icon: ShoppingBag },
  { to: '/profile?tab=orders', tab: 'orders', label: 'Đơn đang bán', icon: Truck },
  { to: '/profile?tab=wishlist', tab: 'wishlist', label: 'Yêu thích', icon: Heart },
  { to: '/messages', tab: 'messages', label: 'Tin nhắn', icon: MessageCircle },
  { to: '/profile/settings', tab: 'settings', label: 'Cài đặt tài khoản', icon: ShieldCheck },
];

export function ProfileShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const tab = location.pathname.split('/')[2] ?? new URLSearchParams(location.search).get('tab') ?? 'overview';
  return <div className="mx-auto grid w-full max-w-[1320px] gap-6 px-4 py-6 md:px-6 lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-8 lg:py-8">
    <aside className="min-w-0">
      <nav aria-label="Tài khoản Mamihub" className="flex gap-1 overflow-x-auto rounded-2xl border border-border bg-white p-2 lg:sticky lg:top-32 lg:flex-col lg:p-3">
        <p className="hidden px-3 pb-3 pt-2 text-xs font-semibold uppercase tracking-widest text-secondary lg:block">Tài khoản của bạn</p>
        {links.map(item => <Link key={item.tab} to={item.to} aria-current={tab === item.tab ? 'page' : undefined} className={`flex shrink-0 items-center gap-3 whitespace-nowrap rounded-xl px-3 py-3 text-sm transition-colors ${tab === item.tab ? 'bg-surface-container-low text-primary font-semibold' : 'text-secondary hover:bg-surface-container-low'}`}><item.icon size={19} />{item.label}</Link>)}
      </nav>
    </aside>
    <div className="min-w-0 space-y-6">{children}</div>
  </div>;
}
