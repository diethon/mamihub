import { FREE_EXCHANGE_ENABLED } from '../../lib/features';
import { ChevronDown, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { InformationPage } from '../../components/common/InformationPage';

const groups = [
  { title: 'Tài khoản', items: [
    { question: 'Tôi có cần hai tài khoản để mua và bán không?', answer: 'Không. Một tài khoản MamiHub có thể mua hàng và đăng bán.' },
    { question: 'Tôi có phải xác minh email mỗi lần đăng nhập không?', answer: 'Không. Xác minh chỉ cần khi tài khoản chưa xác minh email. Khi email đã xác minh, bạn đăng nhập bình thường.' },
    { question: 'Đăng ký bằng Google có dùng mật khẩu MamiHub được không?', answer: 'Có, sau khi bạn tạo mật khẩu riêng. Vào Cài đặt tài khoản → Mật khẩu và bảo mật, bấm Tạo mật khẩu rồi mở liên kết email. Khi đã có mật khẩu, phần này chỉ hiển thị Đổi mật khẩu. Bạn vẫn dùng được đăng nhập Google.' },
    { question: 'Tại sao Google báo email đã được đăng ký?', answer: 'Email đó đã gắn với một tài khoản MamiHub trước đó. Hãy dùng cách đăng nhập ban đầu hoặc Quên mật khẩu? để khôi phục. MamiHub không tự gộp hai cách đăng nhập chỉ dựa trên email.' },
  ] },
  { title: 'Mua hàng', items: [
    { question: 'MamiHub hỗ trợ thanh toán bằng cách nào?', answer: 'Hiện tại, tin bán dùng thanh toán khi nhận hàng (COD). Kiểm tra tiền hàng, phí giao nhận và tổng tiền hiển thị trước khi đặt đơn. Thanh toán thẻ/ngân hàng, giữ tiền và hoàn tiền tự động chưa được cung cấp.' },
    { question: 'Vì sao đồ cho tặng 0đ không thêm vào giỏ hàng được?', answer: 'Đồ cho tặng dùng yêu cầu nhận đồ riêng. Bạn gửi yêu cầu trên tin, chủ tin chấp nhận hoặc từ chối và xác nhận hoàn tất sau khi trao đồ. Không cần đặt đơn COD cho món đồ 0đ.' },
    { question: 'Tôi có thể hủy đơn không?', answer: 'Với đơn bán, nút hủy phụ thuộc trạng thái từng nhóm hàng; xem các thao tác đang được cho phép trong Đơn đã mua. Đơn đã gửi hàng không dùng cùng cách hủy với đơn đang chờ.' },
  ] },
  { title: 'Đăng tin và gợi ý giá', items: [
    { question: 'Tại sao tin mới đăng chưa xuất hiện công khai?', answer: 'Tin cần được quản trị viên duyệt trước khi hiển thị. Mở Tin của tôi để xem trạng thái. Tin bị từ chối sẽ có lý do để bạn sửa và gửi duyệt lại.' },
    { question: 'MamiHub AI có tự thay giá tôi nhập không?', answer: 'Không. AI chỉ đưa gợi ý kèm nguồn và mức độ tin cậy. Giá trong form chỉ cập nhật khi bạn bấm Dùng giá. Người bán quyết định giá cuối cùng.' },
    { question: 'Tôi vẫn đăng tin được khi AI không tìm đủ giá tham khảo chứ?', answer: 'Có. Bạn có thể tự nhập giá và đăng tin. Khi có đủ thông tin, hệ thống có thể đưa gợi ý ước tính với độ tin cậy thấp; kết quả này không phải giá đã được thị trường xác nhận.' },
    { question: 'MamiHub có xác nhận chất lượng hoặc tính chính hãng của sản phẩm không?', answer: 'Tin được kiểm duyệt nội dung, nhưng MamiHub hiện chưa cung cấp kiểm định chất lượng hay xác thực tính chính hãng. Thông tin và các mục nổi bật do người bán tự khai báo. Hãy đối chiếu sản phẩm trước khi giao dịch.' },
  ] },
];

export function FaqPage() {
  return <InformationPage label="MamiHub GIẢI ĐÁP" title="Câu hỏi thường gặp" description="Những điều thường cần biết về tài khoản, mua bán. Chọn một câu hỏi để xem câu trả lời.">
    <div className="space-y-8">{groups.map(({ title, items }) => <section key={title}><h2 className="mb-4 text-xl font-semibold md:text-2xl">{title}</h2><div className="overflow-hidden rounded-2xl border border-border bg-white">{items.filter(item => FREE_EXCHANGE_ENABLED || !item.question.includes('0đ')).map(({ question, answer }) => <details key={question} className="group border-b border-border last:border-b-0"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 p-5 text-sm font-semibold leading-6 text-on-surface marker:content-none hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary md:px-6 md:text-base"><span>{question}</span><ChevronDown size={20} aria-hidden="true" className="shrink-0 text-primary transition-transform group-open:rotate-180 motion-reduce:transition-none" /></summary><p className="px-5 pb-6 text-sm leading-7 text-secondary md:px-6 md:text-base">{answer}</p></details>)}</div></section>)}</div>
    <div className="rounded-2xl border border-secondary-container bg-surface p-6"><h2 className="text-lg font-semibold">Muốn xem từng bước cụ thể?</h2><Link to="/help" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">Mở hướng dẫn sử dụng<ArrowRight size={16} aria-hidden="true" /></Link></div>
  </InformationPage>;
}
