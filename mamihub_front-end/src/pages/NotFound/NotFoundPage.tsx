import { Link } from 'react-router';
import { Button } from '../../components/ui/button';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
  return <main className="pt-36 mx-auto max-w-3xl px-4 pb-20 text-center space-y-5">
    <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-secondary-container text-primary"><Compass size={32} aria-hidden="true" /></span>
    <p className="font-display text-primary text-7xl font-bold">404</p>
    <h1 className="font-display text-3xl md:text-4xl font-bold">Không tìm thấy trang</h1>
    <p className="text-secondary">Liên kết có thể đã thay đổi. Bạn có thể tiếp tục khám phá đồ cho mẹ và bé.</p>
    <div className="flex flex-wrap justify-center gap-3"><Button asChild><Link to="/products">Khám phá sản phẩm</Link></Button><Button variant="outline" asChild><Link to="/">Trang chủ</Link></Button></div>
    <p className="pt-3 text-sm text-secondary">Cần hướng dẫn? <Link to="/help" className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">Xem cách sử dụng MamiHub</Link></p>
  </main>;
}
