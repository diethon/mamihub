import { FREE_EXCHANGE_ENABLED } from '../../lib/features';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Grid2X2, ChevronDown, Plus, Gift, Menu, X, ArrowRight } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '../ui/dropdown-menu';
import { Drawer, DrawerTrigger, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerClose } from '../ui/drawer';

export function Navbar() {
  const { categories = [], user } = useDemo();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const category = new URLSearchParams(location.search).get('category');
  const categoryActive = location.pathname === '/products' && Boolean(category);
  const navigation = [{ label: 'Trang chủ', to: '/' }, { label: 'Khám phá', to: '/products' }, ...(FREE_EXCHANGE_ENABLED ? [{ label: 'Cho tặng 0đ', to: '/giveaway' }] : []),
    ...(user?.role === 'ADMIN' ? [{ label: 'Quản trị', to: '/admin' }] : [])];
  const isActive = (to: string) => location.pathname === to && !(to === '/products' && categoryActive);
  const focusClass = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action';
  const linkClass = (active: boolean) => `inline-flex h-11 shrink-0 items-center gap-1.5 rounded-sm border-b-2 transition-colors duration-200 motion-reduce:transition-none ${focusClass} ${active ? 'border-primary-container text-action font-semibold' : 'border-transparent text-secondary hover:text-action'}`;
  const categoryUrl = (id: string) => `/products?category=${encodeURIComponent(id)}`;
  return (
    <nav aria-label="Khám phá MamiHub" className="border-t border-border text-sm">
      <div className="hidden h-11 items-center gap-6 md:flex lg:gap-7">
      {navigation.map(item => {
        const active = isActive(item.to);
        return <Link key={item.to} to={item.to} aria-current={active ? 'page' : undefined} className={linkClass(active)}>
          {item.to === '/giveaway' && <Gift size={16} aria-hidden="true" />}{item.label}
        </Link>;
      })}
      <DropdownMenu>
        <DropdownMenuTrigger asChild><button type="button" aria-current={categoryActive ? 'page' : undefined} className={linkClass(categoryActive)}><Grid2X2 size={16} aria-hidden="true" />Danh mục<ChevronDown size={14} aria-hidden="true" /></button></DropdownMenuTrigger>
        <DropdownMenuContent align="start" sideOffset={6} aria-label="Danh mục sản phẩm" className="w-[460px] max-w-[calc(100vw-32px)] rounded-2xl border-border bg-surface p-4 shadow-[0_12px_32px_rgba(15,23,42,0.08)]">
          <div className="grid max-h-72 grid-cols-2 gap-1 overflow-y-auto">
            {categories.map(item => <DropdownMenuItem asChild key={item.id} className={`min-h-11 cursor-pointer rounded-lg px-3 py-2 text-sm leading-5 text-secondary transition-colors duration-150 focus:bg-surface-container-low focus:text-action ${categoryActive && category?.split(',').includes(item.id) ? 'bg-surface-container-low font-medium text-action' : ''}`}><Link to={categoryUrl(item.id)}>{item.name}</Link></DropdownMenuItem>)}
          </div>
          <DropdownMenuSeparator className="my-3" />
          <DropdownMenuItem asChild className="min-h-10 cursor-pointer justify-between rounded-lg px-3 font-semibold text-action focus:bg-surface-container-low focus:text-action-hover"><Link to="/products">Xem tất cả danh mục<ArrowRight size={16} aria-hidden="true" /></Link></DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Link to="/listings/new" className={`ml-auto inline-flex items-center gap-1 font-semibold text-action lg:hidden ${focusClass}`}><Plus size={16} aria-hidden="true" />Đăng bán</Link>
      </div>
      <div className="flex h-11 items-center justify-between gap-3 md:hidden">
        <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
          <DrawerTrigger asChild><button type="button" aria-label="Mở menu điều hướng" className={`inline-flex h-10 items-center gap-2 rounded-lg text-secondary ${focusClass}`}><Menu size={18} aria-hidden="true" />Menu</button></DrawerTrigger>
          <DrawerContent className="rounded-t-2xl">
            <DrawerHeader className="relative text-left">
              <DrawerTitle>Khám phá MamiHub</DrawerTitle>
              <DrawerDescription className="sr-only">Navigation chính và danh mục sản phẩm</DrawerDescription>
              <DrawerClose asChild><button type="button" aria-label="Đóng menu điều hướng" className={`absolute right-4 top-3 rounded-lg p-2 text-secondary ${focusClass}`}><X size={18} aria-hidden="true" /></button></DrawerClose>
            </DrawerHeader>
            <nav aria-label="Điều hướng mobile" className="overflow-y-auto px-4 pb-6">
              {navigation.map(item => <Link key={item.to} to={item.to} onClick={() => setMobileOpen(false)} aria-current={isActive(item.to) ? 'page' : undefined} className={`flex min-h-11 items-center gap-2 rounded-lg px-3 ${focusClass} ${isActive(item.to) ? 'bg-surface-container-low font-semibold text-action' : 'text-secondary hover:bg-surface-container-low'}`}>
                {item.to === '/giveaway' && <Gift size={16} aria-hidden="true" />}{item.label}
              </Link>)}
              <details className="group mt-2 border-t border-border pt-2" open={categoryActive || undefined}>
                <summary aria-current={categoryActive ? 'page' : undefined} className={`flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-3 [&::-webkit-details-marker]:hidden ${focusClass} ${categoryActive ? 'font-semibold text-action' : 'text-secondary'}`}><Grid2X2 size={16} aria-hidden="true" />Danh mục<ChevronDown size={16} className="ml-auto group-open:rotate-180" aria-hidden="true" /></summary>
                <div className="ml-3 border-l border-secondary-container pl-3">
                  {categories.map(item => <Link key={item.id} to={categoryUrl(item.id)} onClick={() => setMobileOpen(false)} className={`flex min-h-11 items-center rounded-lg px-3 py-2 ${focusClass} ${categoryActive && category?.split(',').includes(item.id) ? 'bg-surface-container-low font-medium text-action' : 'text-secondary hover:bg-surface-container-low hover:text-action'}`}>{item.name}</Link>)}
                  <Link to="/products" onClick={() => setMobileOpen(false)} className={`flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold text-action ${focusClass}`}>Xem tất cả danh mục<ArrowRight size={16} aria-hidden="true" /></Link>
                </div>
              </details>
            </nav>
          </DrawerContent>
        </Drawer>
        {FREE_EXCHANGE_ENABLED && <Link to="/giveaway" aria-current={isActive('/giveaway') ? 'page' : undefined} className={linkClass(isActive('/giveaway'))}><Gift size={16} aria-hidden="true" />Cho tặng 0đ</Link>}
        <Link to="/listings/new" className={`inline-flex min-h-11 items-center gap-1 rounded-lg px-1 font-semibold text-action ${focusClass}`}><Plus size={16} aria-hidden="true" />Đăng bán</Link>
      </div>
    </nav>
  );
}
