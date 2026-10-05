import { Link, useLocation } from 'react-router';
import { Grid2X2, ChevronDown, Plus, Gift } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '../ui/dropdown-menu';

export function Navbar() {
  const { categories = [] } = useDemo();
  const location = useLocation();
  const category = new URLSearchParams(location.search).get('category');
  const navigation = [{ label: 'Trang chủ', to: '/' }, { label: 'Khám phá', to: '/products' }, { label: 'Cho tặng 0đ', to: '/giveaway' }];
  const linkClass = (active: boolean) => `flex h-full shrink-0 items-center gap-1.5 rounded-sm border-b-2 transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${active ? 'border-primary-container text-primary font-semibold' : 'border-transparent text-secondary hover:text-primary'}`;
  return (
    <nav aria-label="Khám phá Mamihub" className="flex h-11 items-center gap-4 overflow-x-auto whitespace-nowrap border-t border-border text-sm md:gap-6">
      {navigation.map(item => {
        const active = item.to === '/giveaway' ? location.pathname === '/giveaway' : location.pathname === item.to && !category;
        return <Link key={item.to} to={item.to} aria-current={active ? 'page' : undefined} className={`${linkClass(active)} ${item.to === '/' ? 'hidden sm:flex' : ''}`}>
          {item.to === '/giveaway' && <Gift size={16} className="text-primary" aria-hidden="true" />}{item.label}
        </Link>;
      })}
      <Link to="/listings/new" className="flex h-full shrink-0 items-center gap-1 font-semibold text-primary lg:hidden"><Plus size={16} aria-hidden="true" />Đăng bán</Link>
      <DropdownMenu><DropdownMenuTrigger className="flex shrink-0 items-center gap-2 font-semibold text-on-surface focus-visible:outline-2 focus-visible:outline-primary"><Grid2X2 size={17} aria-hidden="true" />Danh mục<ChevronDown size={14} aria-hidden="true" /></DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-80 w-64 rounded-xl">{categories.length ? categories.map(item => <DropdownMenuItem asChild key={item.id}><Link to={`/products?category=${encodeURIComponent(item.id)}`}>{item.name}</Link></DropdownMenuItem>) : <DropdownMenuItem asChild><Link to="/products">Khám phá sản phẩm</Link></DropdownMenuItem>}</DropdownMenuContent>
      </DropdownMenu>
      {categories.map(item => <Link key={item.id} to={`/products?category=${encodeURIComponent(item.id)}`} aria-current={location.pathname === '/products' && category === item.id ? 'page' : undefined} className={linkClass(location.pathname === '/products' && category === item.id)}>{item.name}</Link>)}
    </nav>
  );
}
