import { FREE_EXCHANGE_ENABLED } from '../../lib/features';
import { Link } from 'react-router';
import { ArrowRight, ShoppingBag, PackagePlus, Gift, ShieldCheck, UserRound, Sparkles } from 'lucide-react';
import { InformationPage } from '../../components/common/InformationPage';
import { SupportEmailLink } from '../../components/common/SupportEmailLink';
import { supportEmail } from '../../lib/supportEmail';

const guides = [
  { id: 'buy', icon: ShoppingBag, title: 'Mua hàng và thanh toán COD', link: '/products', action: 'Khám phá sản phẩm',
    steps: ['Xem ảnh, tình trạng, mô tả và hồ sơ người bán. Đọc kỹ thông tin về lỗi hoặc phụ kiện đi kèm trước khi chọn mua.', 'Thêm sản phẩm bán vào giỏ và chọn những món muốn đặt.', 'Chọn địa chỉ nhận hàng, kiểm tra số lượng, tiền hàng, phí giao nhận và tổng tiền rồi đặt đơn COD.', 'Theo dõi trạng thái trong Đơn đã mua. Khi người bán đã gửi hàng, bạn có thể ghi nhận kết quả nhận hàng theo hướng dẫn trong chi tiết đơn.'],
    note: 'COD là thanh toán khi nhận hàng. Việc kiểm tra hàng cần phù hợp với thông tin đơn và thỏa thuận giao nhận. MamiHub hiện chưa cung cấp giữ tiền, hoàn tiền tự động hoặc theo dõi đơn vị vận chuyển.' },
  { id: 'sell', icon: PackagePlus, title: 'Đăng bán và quản lý tin', link: '/listings/new', action: 'Tạo tin đăng',
    steps: ['Chọn danh mục, nhập tên sản phẩm, tình trạng và mô tả cụ thể. Dùng ảnh thực tế, nêu rõ lỗi và phụ kiện nếu có.', 'Nhập giá, số lượng và địa chỉ giao nhận. Bạn có thể dùng các thông tin nổi bật gợi ý, nhưng chỉ chọn điều đúng với sản phẩm.', 'Lưu bản nháp để hoàn thiện sau hoặc gửi duyệt. Tin đang chờ duyệt chưa xuất hiện công khai.', 'Mở Tin của tôi để xem trạng thái. Nếu bị từ chối, đọc lý do rồi sửa và gửi lại. Khi có đơn, xử lý đơn trong phần Đơn bán.'],
    note: 'Không đăng đồ cấm hoặc thông tin sai lệch. Tin đang được giữ cho đơn hàng hoặc đã hoàn tất bán có giới hạn chỉnh sửa để bảo vệ giao dịch.' },
  { id: 'free', icon: Gift, title: 'Cho tặng và nhận đồ 0đ', link: '/giveaway', action: 'Khám phá đồ cho tặng',
    steps: ['Chọn loại tin Cho tặng 0đ khi đăng món đồ muốn chia sẻ. Mô tả tình trạng và cách giao nhận rõ ràng.', 'Người muốn nhận mở tin và gửi yêu cầu nhận đồ. Món đồ 0đ không đi qua giỏ hàng hoặc đặt đơn COD.', 'Chủ tin xem yêu cầu trong phần Yêu cầu nhận đồ và chấp nhận hoặc từ chối. Người gửi có thể hủy yêu cầu đang chờ.', 'Sau khi trao đồ, chủ tin xác nhận đã trao để hoàn tất. Tin hoàn tất không tiếp tục nhận yêu cầu mới.'],
    note: '0đ là giá của món đồ. Hãy thống nhất việc giao nhận và các chi phí giao nhận phát sinh trước khi nhận đồ.' },
  { id: 'pricing', icon: Sparkles, title: 'Dùng gợi ý giá MamiHub AI', link: '/listings/new', action: 'Mở form đăng tin',
    steps: ['Nhập thông tin sản phẩm, thương hiệu/dòng sản phẩm nếu có, tình trạng và thời gian sử dụng.', 'Bấm Phân tích giá với MamiHub AI khi muốn tham khảo. Xem nguồn dữ liệu, lý do đề xuất và độ tin cậy.', 'Chỉ khi bấm Dùng giá, mức đề xuất mới được cập nhật vào form. Bạn vẫn có thể tự điều chỉnh trước khi gửi tin.'],
    note: 'Gợi ý không bảo đảm bán được ở mức giá đó. Khi dữ liệu ít, kết quả có thể chỉ là ước tính sơ bộ. AI lỗi hoặc thiếu dữ liệu không ngăn bạn tự nhập giá và đăng tin.' },
  { id: 'account', icon: UserRound, title: 'Tài khoản và mật khẩu', link: '/profile/settings', action: 'Mở cài đặt tài khoản',
    steps: ['Đăng ký bằng email và nhập mã xác minh được gửi tới email đó. Tài khoản đã xác minh không cần thực hiện lại bước này khi đăng nhập.', 'Bạn cũng có thể đăng ký/đăng nhập bằng Google. Một tài khoản có thể vừa mua, vừa bán.', 'Nếu tài khoản Google chưa có mật khẩu MamiHub, mở Cài đặt tài khoản → Mật khẩu và bảo mật → Tạo mật khẩu và làm theo liên kết email.', 'Nếu đã có mật khẩu, dùng Đổi mật khẩu trong cài đặt. Khi quên mật khẩu, chọn Quên mật khẩu? ở trang đăng nhập.'],
    note: 'Liên kết đặt mật khẩu có thời hạn và chỉ dùng một lần. Sau khi đặt hoặc đổi mật khẩu, hãy đăng nhập lại. Không dùng mật khẩu Google để đăng nhập vào ô mật khẩu MamiHub.' },
  { id: 'reports', icon: ShieldCheck, title: 'Báo cáo và giao nhận an toàn', link: '/faq', action: 'Xem câu hỏi thường gặp',
    steps: ['Đối chiếu ảnh, mô tả và tình trạng sản phẩm. Kiểm tra lại thông tin nhận hàng và chi phí trước khi xác nhận giao dịch.', 'Khi thấy dấu hiệu lừa đảo, spam hoặc nội dung không phù hợp, dùng nút Báo cáo trên tin đăng hoặc hồ sơ người bán.', 'Mô tả sự việc rõ ràng để quản trị viên có căn cứ xem xét. Việc kiểm duyệt không thay thế xác minh của người mua và người bán.'],
    note: 'Không chia sẻ mật khẩu, mã OTP hoặc liên kết đặt lại mật khẩu. Cẩn trọng với yêu cầu chuyển tiền tới nơi khác hoặc cung cấp thông tin vượt quá nhu cầu giao nhận.' },
] as const;

export function HelpPage() {
  const email = supportEmail(import.meta.env.VITE_SUPPORT_EMAIL);
  return <InformationPage label="BẮT ĐẦU CÙNG MamiHub" title="Hướng dẫn MamiHub" description="Từ tìm món đồ đầu tiên đến đăng bán: chọn nội dung bạn cần để xem các bước thực hiện.">
    <nav aria-label="Chọn nội dung hướng dẫn" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{guides.filter(guide => FREE_EXCHANGE_ENABLED || guide.id !== 'free').map(({ id, title, icon: Icon }) => <a key={id} href={'#' + id} className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-white p-4 text-sm font-medium text-on-surface transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"><Icon className="shrink-0 text-primary" size={20} aria-hidden="true" />{title}<ArrowRight className="ml-auto shrink-0 text-secondary" size={16} aria-hidden="true" /></a>)}</nav>
    <div className="space-y-5">{guides.filter(guide => FREE_EXCHANGE_ENABLED || guide.id !== 'free').map(({ id, title, icon: Icon, steps, note, link, action }) => <section id={id} key={id} aria-labelledby={'guide-' + id} className="scroll-mt-36 rounded-3xl border border-border bg-white p-5 md:p-8"><div className="mb-5 flex items-center gap-3"><span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary-container text-primary"><Icon size={22} aria-hidden="true" /></span><h2 id={'guide-' + id} className="text-xl font-semibold md:text-2xl">{title}</h2></div><ol className="list-decimal space-y-3 pl-6 text-sm leading-7 text-secondary md:text-base">{steps.map(step => <li key={step} className="pl-1 marker:font-semibold marker:text-primary">{step}</li>)}</ol><p className="mt-5 border-t border-border pt-4 text-sm leading-7 text-secondary">{note}</p><Link to={link} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">{action}<ArrowRight size={16} aria-hidden="true" /></Link></section>)}</div>
    {email && <section id="support" aria-labelledby="support-title" className="scroll-mt-36 rounded-3xl border border-secondary-container bg-white p-5 md:p-8">
      <h2 id="support-title" className="text-xl font-semibold md:text-2xl">Hỗ trợ từ MamiHub</h2>
      <p className="my-4 text-sm leading-7 text-secondary md:text-base">Bạn có thể gửi email cho đội ngũ MamiHub ngay cả khi không đăng nhập hoặc tài khoản bị khóa. Nêu mã giao dịch nếu có và mô tả ngắn vấn đề cần hỗ trợ.</p>
      <SupportEmailLink email={email} />
      <p className="mt-4 text-sm leading-7 text-secondary">Không gửi mật khẩu, mã OTP hoặc liên kết đặt lại mật khẩu. Email hỗ trợ dành cho đội ngũ MamiHub; thông tin giao nhận giữa hai bên được xem theo quyền trong chi tiết giao dịch.</p>
    </section>}
  </InformationPage>;
}
