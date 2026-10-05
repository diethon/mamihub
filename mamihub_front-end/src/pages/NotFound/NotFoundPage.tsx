import { Link } from 'react-router';
import { Button } from '../../components/ui/button';

export function NotFoundPage() {
  return <main className="pt-36 mx-auto max-w-3xl px-4 pb-20 text-center space-y-5">
    <p className="font-display text-primary-container text-7xl font-bold">404</p>
    <h1 className="font-display text-3xl md:text-4xl font-bold">Không tìm thấy trang</h1>
    <p className="text-secondary">Liên kết có thể đã thay đổi. Bạn có thể tiếp tục khám phá đồ cho mẹ và bé.</p>
    <div className="flex flex-wrap justify-center gap-3"><Button asChild><Link to="/products">Khám phá sản phẩm</Link></Button><Button variant="outline" asChild><Link to="/">Trang chủ</Link></Button></div>
  </main>;
}
