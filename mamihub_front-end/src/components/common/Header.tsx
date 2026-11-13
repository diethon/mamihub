import { FREE_EXCHANGE_ENABLED } from '../../lib/features';
import { Heart, ShoppingBag, Plus, UserRound, ChevronDown, LogOut, Package, Truck, Gift, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { useDemo } from '../../context/DemoContext';
import { Button } from '../ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '../ui/dropdown-menu';
import { Navbar } from './Navbar';
import { SearchBar } from './SearchBar';
import { BrandLogo } from './BrandLogo';
import { isNativeApp } from '../../lib/platform';
import type { User } from '../../types/user';

export function Header({ user }: { user: User | undefined }) {
  const { logout, account } = useDemo();
  const count = account.cart.reduce((total, item) => total + item.quantity, 0);

  if (isNativeApp) {
    return (
      <header className="mamihub-header fixed inset-x-0 top-0 z-50 border-b border-border/80 bg-white/95 backdrop-blur-md shadow-xs pt-[env(safe-area-inset-top,0px)]">
        <div className="flex items-center gap-2.5 px-3 py-2">
          <Link to="/" className="shrink-0 flex items-center" aria-label="MamiHub — Trang chủ">
            <BrandLogo className="h-6 w-auto" />
          </Link>
          <div className="flex-1 min-w-0">
            <SearchBar />
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <Link
              to="/cart"
              aria-label="Giỏ hàng"
              title="Giỏ hàng"
              className="relative p-2 text-secondary hover:text-primary active:scale-95 transition-transform"
            >
              <ShoppingBag size={21} />
              {count > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-action text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </Link>
            {user ? (
              <Link to="/profile" aria-label="Tài khoản" className="p-1 active:scale-95 transition-transform">
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="size-7 rounded-full object-cover" />
                ) : (
                  <span className="flex size-7 items-center justify-center rounded-full bg-secondary-container font-semibold text-xs text-primary">
                    {user.name.charAt(0)}
                  </span>
                )}
              </Link>
            ) : (
              <Link to="/login" aria-label="Đăng nhập" className="p-2 text-secondary hover:text-primary active:scale-95 transition-transform">
                <UserRound size={21} />
              </Link>
            )}
          </div>
        </div>
      </header>
    );
  }

  return <header className="mamihub-header fixed inset-x-0 top-0 z-50 border-b border-border bg-white shadow-xs pt-[env(safe-area-inset-top,0px)]">
    <div className="mx-auto max-w-[1320px] px-4 md:px-6">
      <div className="mamihub-topbar grid items-center gap-3 py-3 md:gap-5">
      <Link to="/" className="inline-flex items-center" aria-label="MamiHub — Trang chủ"><BrandLogo className="h-auto w-[132px] md:w-[168px]" /></Link>
        <SearchBar />
        <div className="mamihub-actions flex items-center justify-end gap-1 lg:gap-2">
          <Link to="/favorites" aria-label="Yêu thích" title="Yêu thích" className="hidden rounded-xl p-2.5 text-secondary hover:bg-accent md:inline-flex"><Heart size={22} /></Link>
          <Link to="/cart" aria-label="Giỏ hàng" title="Giỏ hàng" className="relative rounded-xl p-2.5 text-secondary hover:bg-accent"><ShoppingBag size={22} />{count > 0 && <span className="absolute right-0 top-0 min-w-5 rounded-full bg-action px-1 text-center text-xs font-semibold text-white">{count > 99 ? '99+' : count}</span>}</Link>
          {user ? <DropdownMenu>
            <DropdownMenuTrigger asChild><button aria-label="Menu tài khoản" className="flex min-w-0 items-center gap-2 rounded-xl p-2 hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary">
              {user.avatar ? <img src={user.avatar} alt="" className="size-8 rounded-full object-cover" /> : <span className="flex size-8 items-center justify-center rounded-full bg-secondary-container font-semibold text-primary">{user.name.charAt(0)}</span>}
              <span className="hidden max-w-24 truncate text-sm font-semibold xl:block">{user.name}</span><ChevronDown size={14} className="hidden xl:block" />
            </button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 rounded-2xl p-2">
              <DropdownMenuLabel className="truncate">{user.name}</DropdownMenuLabel><DropdownMenuSeparator />
              {[
                { to: '/profile', label: 'Hồ sơ của tôi', icon: UserRound },
                { to: '/listings', label: 'Tin của tôi', icon: Package },
                { to: '/orders', label: 'Đơn đã mua', icon: ShoppingBag },
                { to: '/profile?tab=orders', label: 'Đơn đang bán', icon: Truck },
                { to: '/favorites', label: 'Yêu thích', icon: Heart },
                { to: '/profile/addresses', label: 'Sổ địa chỉ', icon: Package },
                { to: '/profile/settings', label: 'Cài đặt tài khoản', icon: ShieldCheck },
                ...(FREE_EXCHANGE_ENABLED ? [{ to: '/exchanges', label: 'Cho tặng 0đ', icon: Gift }] : []),
                ...(user.role === 'ADMIN' ? [{ to: '/admin', label: 'Quản trị', icon: ShieldCheck }] : []),
              ].map(item => <DropdownMenuItem key={item.to} asChild className="rounded-lg py-2.5"><Link to={item.to}><item.icon size={18} />{item.label}</Link></DropdownMenuItem>)}
              <DropdownMenuSeparator /><DropdownMenuItem onSelect={logout} className="rounded-lg py-2.5"><LogOut size={18} />Đăng xuất</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu> : <Button variant="ghost" asChild size="icon"><Link to="/login" aria-label="Đăng nhập"><UserRound size={22} /></Link></Button>}
          <Button asChild className="hidden h-11 rounded-xl lg:inline-flex"><Link to="/listings/new" data-path="post-listing"><Plus size={18} />Đăng bán</Link></Button>
        </div>
      </div>
      <Navbar />
    </div>
  </header>;
}
