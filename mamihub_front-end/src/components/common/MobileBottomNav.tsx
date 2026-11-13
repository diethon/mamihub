import { Link, useLocation } from 'react-router';
import { Home, Compass, Plus, ShoppingBag, UserRound } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';

export function MobileBottomNav() {
  const location = useLocation();
  const { user, account } = useDemo();
  const cartCount = account.cart.reduce((total, item) => total + item.quantity, 0);

  // Ẩn thanh bottom nav trên trang admin để không che giao diện quản trị
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  const navItems = [
    { label: 'Trang chủ', to: '/', icon: Home, exact: true },
    { label: 'Khám phá', to: '/products', icon: Compass, exact: false },
    { label: 'Đăng bán', to: '/listings/new', icon: Plus, isAction: true },
    { label: 'Đơn hàng', to: user ? '/orders' : '/login', icon: ShoppingBag, badge: cartCount, exact: false },
    { label: user ? 'Tài khoản' : 'Đăng nhập', to: user ? '/profile' : '/login', icon: UserRound, exact: false },
  ];

  const checkActive = (to: string, exact?: boolean) => {
    if (exact) return location.pathname === to;
    if (to === '/products') {
      return location.pathname === '/products' || location.pathname === '/giveaway';
    }
    if (to === '/profile') {
      return location.pathname.startsWith('/profile') || location.pathname.startsWith('/listings');
    }
    return location.pathname.startsWith(to);
  };

  return (
    <nav
      aria-label="Thanh điều hướng ứng dụng"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[max(8px,env(safe-area-inset-bottom))] pt-1 md:hidden select-none"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto px-1">
        {navItems.map((item) => {
          const active = checkActive(item.to, item.exact);
          const Icon = item.icon;

          if (item.isAction) {
            return (
              <Link
                key={item.label}
                to={item.to}
                className="group relative flex flex-col items-center justify-center -top-3 focus:outline-none"
                aria-label={item.label}
              >
                <div className="size-12 rounded-full bg-linear-to-tr from-[#f17899] to-[#fb7185] text-white flex items-center justify-center shadow-lg shadow-pink-500/30 border-2 border-white transition-transform active:scale-90 group-hover:scale-105">
                  <Plus className="size-6 stroke-[2.6]" />
                </div>
                <span className="text-[10px] font-medium text-slate-700 mt-0.5">
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.label}
              to={item.to}
              className={`relative flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-colors duration-150 active:scale-95 ${
                active ? 'text-[#f17899]' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <div className="relative">
                <Icon className={`size-5 transition-transform ${active ? 'scale-110 stroke-[2.3]' : 'stroke-[1.8]'}`} />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#f17899] text-white text-[9px] font-bold flex items-center justify-center shadow-xs">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                ) : null}
              </div>
              <span className={`text-[10px] tracking-tight mt-1 ${active ? 'font-semibold text-[#f17899]' : 'font-medium'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
