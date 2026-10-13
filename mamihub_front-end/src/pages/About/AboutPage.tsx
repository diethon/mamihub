import { Heart, Recycle, Users, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { InformationPage } from '../../components/common/InformationPage';
import { Button } from '../../components/ui/button';

const values = [
  { icon: Heart, title: 'Chia sẻ cùng mẹ và bé', description: 'Một món đồ bé không còn dùng có thể tiếp tục đồng hành cùng gia đình khác. Mamihub tạo nơi để những món đồ ấy tìm được người cần.' },
  { icon: Recycle, title: 'Thêm một vòng sử dụng', description: 'Mua bán đồ đã qua sử dụng và cho tặng giúp tận dụng những món đồ còn tốt, đồng thời có thêm lựa chọn phù hợp với nhu cầu và ngân sách.' },
  { icon: Users, title: 'Một tài khoản, nhiều cách tham gia', description: 'Bạn có thể mua, đăng bán hoặc cho tặng đồ trên cùng một tài khoản. Hãy chia sẻ thông tin rõ ràng và tôn trọng người cùng giao dịch.' },
];

export function AboutPage() {
  return <InformationPage label="VỀ MAMIHUB" title="Giới thiệu Mamihub" description="Nơi mua bán và chia sẻ đồ dùng cho mẹ và bé. Trao đồ cũ, gửi yêu thương và mở ra một hành trình sử dụng mới.">
    <section className="grid gap-6 rounded-3xl border border-border bg-white p-6 md:grid-cols-2 md:p-8">
      <div><h2 className="text-xl font-semibold md:text-2xl">Những món đồ nhỏ, giá trị còn dài</h2><p className="mt-4 text-base leading-7 text-secondary">Bé lớn lên từng ngày, nhu cầu của gia đình cũng thay đổi. Mamihub là nền tảng kết nối người mua và người bán đồ dùng cho mẹ và bé, bao gồm các món đồ đã qua sử dụng và những món được cho tặng 0đ.</p></div>
      <div className="space-y-4 text-base leading-7 text-secondary"><p>Bạn có thể xem ảnh, mô tả, tình trạng sản phẩm và hồ sơ người đăng trước khi quyết định. Với người bán, thông tin trung thực và ảnh thực tế giúp người mua hiểu rõ món đồ mình sẽ nhận.</p><p>Mamihub hỗ trợ đăng tin, kiểm duyệt và quản lý giao dịch. Người mua và người bán vẫn cần đối chiếu tình trạng, cách giao nhận và thông tin đơn hàng.</p></div>
    </section>
    <section aria-labelledby="about-values"><h2 id="about-values" className="mb-5 text-xl font-semibold md:text-2xl">Điều Mamihub hướng đến</h2><div className="grid gap-4 md:grid-cols-3">{values.map(({ icon: Icon, title, description }) => <article key={title} className="rounded-2xl border border-border bg-white p-6"><span className="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-secondary-container text-primary"><Icon size={22} aria-hidden="true" /></span><h3 className="text-lg font-semibold">{title}</h3><p className="mt-3 text-sm leading-7 text-secondary">{description}</p></article>)}</div></section>
    <section className="rounded-3xl border border-secondary-container bg-surface p-6 md:p-8"><h2 className="text-xl font-semibold md:text-2xl">Bắt đầu theo cách của bạn</h2><p className="mt-3 max-w-3xl text-base leading-7 text-secondary">Tìm món đồ phù hợp, đăng bán món bé không còn dùng hoặc chia sẻ một món đồ 0đ với gia đình khác. Nếu cần trợ giúp, bạn có thể xem hướng dẫn từng bước.</p><div className="mt-6 flex flex-wrap gap-3"><Button asChild className="rounded-xl"><Link to="/products">Khám phá sản phẩm<ArrowRight aria-hidden="true" /></Link></Button><Button asChild variant="outline" className="rounded-xl"><Link to="/giveaway">Xem đồ cho tặng</Link></Button><Button asChild variant="outline" className="rounded-xl"><Link to="/listings/new">Đăng tin mới</Link></Button></div></section>
  </InformationPage>;
}
