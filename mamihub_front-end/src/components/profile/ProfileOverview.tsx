import { Link } from 'react-router';
import { Package, ShoppingBag, Heart, MapPin, ShieldCheck, Pencil, Share2 } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { Button } from '../ui/button';
import { formatMonthYear } from '../../utils/formatDate';
import { formatCurrency } from '../../utils/formatCurrency';
import { AvatarEditor } from './AvatarEditor';
import { OrderStatusBadge } from '../common/OrderStatusBadge';

export function ProfileOverview() {
  const { user, state, account } = useDemo();
  if (!user) return null;
  const own = state.products.filter(product => product.sellerId === user.id);
  const orders = state.orders.filter(order => order.userId === user.id);
  const address = state.addresses.find(item => item.isDefault) ?? state.addresses[0];
  return <>
    <section className="relative overflow-hidden rounded-3xl border border-secondary-container bg-white p-6 md:p-8">
      <div className="absolute inset-y-0 right-0 w-1/4 rounded-l-full bg-surface-container-low" aria-hidden="true" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="relative shrink-0"><div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary-container font-display text-4xl font-bold text-primary">{user.avatar ? <img src={user.avatar} alt={user.name} className="size-full object-cover" /> : user.name.charAt(0)}</div><div className="absolute -bottom-1 -right-1"><AvatarEditor /></div></div>
        <div className="min-w-0 flex-1 space-y-1"><p className="text-sm text-secondary">Chào mừng trở lại</p><h1 className="font-display text-3xl font-bold md:text-4xl">{user.name}</h1><p className="break-all text-sm text-secondary">{user.email}</p><p className="text-sm text-secondary">Tham gia từ {formatMonthYear(user.joinedAt)}</p></div>
        <div className="flex flex-wrap gap-2 sm:flex-col"><Button className="rounded-xl" data-demo-action="edit-profile"><Pencil size={16} />Chỉnh sửa hồ sơ</Button><Button variant="outline" className="rounded-xl" data-demo-action="share" data-demo-id={`${window.location.origin}/profile?seller=${user.id}`}><Share2 size={16} />Chia sẻ hồ sơ</Button></div>
      </div>
    </section>
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {[{ count: own.filter(item => item.status === 'ACTIVE').length, label: 'Tin đang hiển thị', to: '/profile?tab=selling', icon: Package }, { count: orders.length, label: 'Đơn đã mua', to: '/profile?tab=bought', icon: ShoppingBag }, { count: account.favorites.length, label: 'Yêu thích', to: '/profile?tab=wishlist', icon: Heart }].map(item => <Link key={item.to} to={item.to} className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-white p-3 text-center transition-colors hover:border-primary-container sm:flex-row sm:p-5 sm:text-left"><span className="hidden rounded-xl bg-surface-container-low p-3 text-primary sm:block"><item.icon size={22} /></span><div><p className="font-display text-3xl font-bold leading-none">{item.count}</p><p className="mt-1 text-sm text-secondary">{item.label}</p></div></Link>)}
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-2xl border border-border bg-white p-6"><div className="mb-4 flex items-center gap-2"><MapPin size={20} className="text-primary" /><h2 className="text-lg font-semibold">Địa chỉ nhận hàng</h2></div>{address ? <div className="space-y-2"><p className="font-semibold">{address.recipientName} <span className="font-normal text-secondary">· {address.phone}</span></p><p className="break-words text-sm leading-relaxed text-secondary">{address.formattedAddress ?? address.address}</p></div> : <p className="text-sm leading-relaxed text-secondary">Lưu địa chỉ để đặt hàng thuận tiện hơn.</p>}<Button asChild variant="link" className="mt-3 px-0"><Link to="/profile/addresses">Quản lý địa chỉ</Link></Button></section>
      <section className="rounded-2xl border border-border bg-white p-6"><div className="mb-4 flex items-center gap-2"><ShieldCheck size={20} className="text-primary" /><h2 className="text-lg font-semibold">Bảo mật tài khoản</h2></div><p className="text-sm leading-relaxed text-secondary">Quản lý thông tin cá nhân và cập nhật mật khẩu của bạn.</p><Button asChild variant="link" className="mt-3 px-0"><Link to="/profile/settings">Cài đặt tài khoản</Link></Button></section>
    </div>
    <section className="rounded-2xl border border-border bg-white p-6"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Tin đăng gần đây</h2><Link to="/profile?tab=selling" className="text-sm font-semibold text-primary">Xem tất cả</Link></div>{own.length ? <div className="space-y-3">{own.slice(0, 3).map(item => <Link key={item.id} to={item.status === 'SOLD' ? '/profile?tab=selling' : `/listings/new?edit=${item.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-surface-container-low"><img src={item.images[0]} alt="" className="size-14 rounded-xl object-cover" /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{item.name}</span><span className="text-sm text-secondary">{formatCurrency(item.price)}</span></span></Link>)}</div> : <div className="rounded-xl bg-surface-container-low p-5 text-center"><Package className="mx-auto mb-3 text-primary" size={28} /><p className="font-semibold">Bạn chưa có tin đăng nào</p><p className="mt-2 text-sm text-secondary">Chia sẻ những món đồ hữu ích với các phụ huynh trên MamiHub.</p><Button asChild className="mt-4 rounded-xl"><Link to="/listings/new">Đăng sản phẩm đầu tiên</Link></Button></div>}</section>
    <section className="rounded-2xl border border-border bg-white p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Đơn mua gần đây</h2><Link to="/profile?tab=bought" className="text-sm font-semibold text-primary">Xem tất cả đơn</Link></div>{orders.length ? <div className="space-y-3">{orders.slice(0, 3).map(order => <Link key={order.id} to={`/orders/${order.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl p-3 hover:bg-surface-container-low"><div className="min-w-0"><p className="text-sm font-semibold">{new Date(order.createdAt).toLocaleDateString('vi-VN')}</p><p className="mt-1 text-sm text-secondary">{order.items.length} sản phẩm · {formatCurrency(order.totals.total)}</p></div><OrderStatusBadge status={order.status} /></Link>)}</div> : <p className="text-sm text-secondary">Bạn chưa có đơn mua nào. Khám phá sản phẩm để tìm đồ dùng phù hợp cho mẹ và bé.</p>}</section>
  </>;
}
