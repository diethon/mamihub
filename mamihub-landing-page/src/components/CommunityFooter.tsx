import { BrandLogo } from "./BrandLogo";
import { marketplaceUrl } from "../config";
import { ArrowRight, Heart, Plus } from "lucide-react";
const faqs = [
  {
    question: "Mình có thể vừa mua, vừa bán trên một tài khoản không?",
    answer:
      "Được chứ! Với một tài khoản, bạn có thể mua đồ cho bé, đăng bán đồ không còn dùng và quản lý các đơn hàng của mình.",
  },
  {
    question: "Mình đăng bán đồ cho bé như thế nào?",
    answer:
      "Đăng nhập, tạo tin với ảnh thật, chọn danh mục, mô tả tình trạng và đặt giá bán. Sau khi gửi, tin sẽ được quản trị viên xem xét trước khi hiển thị công khai.",
  },
  {
    question: "Tin đăng có được kiểm duyệt không?",
    answer:
      "Tin đăng cần được quản trị viên xem xét trước khi hiển thị công khai. Kiểm duyệt tin không thay thế việc kiểm tra chất lượng thực tế; hãy xem kỹ mô tả, hình ảnh và kiểm tra đồ khi nhận.",
  },
  {
    question: "Làm gì khi thấy tin đăng có dấu hiệu bất thường?",
    answer:
      "Sử dụng chức năng báo cáo tin đăng hoặc người dùng trên nền tảng để quản trị viên xem xét. Tránh cung cấp thông tin nhạy cảm hay thanh toán khi chưa làm rõ thông tin sản phẩm.",
  },
];
interface CommunityFooterProps {
  onOpenDownloadModal?: () => void;
  onOpenFeedbackModal?: () => void;
}
export function CommunityFooter({
  onOpenDownloadModal,
  onOpenFeedbackModal,
}: CommunityFooterProps) {
  return (
    <>
      <section className="section-space faq-section">
        <div className="landing-container faq-grid">
          <div>
            <span className="eyebrow">MẸ HỎI, MAMIHUB ĐÁP</span>
            <h2>
              Một chút giải đáp,
              <br />
              <span>thêm phần an tâm.</span>
            </h2>
            <p>Còn điều gì mẹ muốn chia sẻ?</p>
            <button className="text-link" onClick={onOpenFeedbackModal}>
              Góp ý cùng tụi mình <ArrowRight size={17} />
            </button>
          </div>
          <div className="faq-list">
            {faqs.map((faq, index) => (
              <details key={faq.question} open={index === 0 ? true : undefined}>
                <summary>
                  {faq.question}
                  <Plus size={19} />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <footer className="site-footer">
        <div className="landing-container">
          <div className="footer-top">
            <div>
              <span className="eyebrow">CÙNG NHAU VIẾT TIẾP</span>
              <h2>
                Đồ nhỏ trao tay.
                <br />
                <span>Yêu thương ở lại.</span>
                <Heart size={35} strokeWidth={1.5} />
              </h2>
            </div>
            <a className="button-primary" href={marketplaceUrl}>
              Vào chợ Mamihub <ArrowRight size={18} />
            </a>
          </div>
          <div className="footer-bottom">
            <a href="#main-content" className="footer-brand">
              <BrandLogo />
              <span>Mua bán tử tế. Tiếp nối yêu thương.</span>
            </a>
            <nav aria-label="Liên kết cuối trang">
              <a href="#story">Về Mamihub</a>
              <a href={marketplaceUrl}>Vào chợ Mamihub</a>
              <button onClick={onOpenFeedbackModal}>Gửi góp ý</button>
            </nav>
            <small>© {new Date().getFullYear()} Mamihub</small>
          </div>
        </div>
      </footer>
    </>
  );
}
