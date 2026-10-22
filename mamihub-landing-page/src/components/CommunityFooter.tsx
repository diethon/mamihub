import { useState } from "react";
import { motion } from "motion/react";
import { Reveal, RevealLine } from "../motion/Reveal";
import { useMotionPreferences } from "../motion/preferences";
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
function FaqItem({
  question,
  answer,
  defaultOpen,
}: {
  question: string;
  answer: string;
  defaultOpen: boolean;
}) {
  const { enabled } = useMotionPreferences();
  const [expanded, setExpanded] = useState(defaultOpen);
  const [present, setPresent] = useState(defaultOpen);
  return (
    <details open={expanded || present}>
      <summary
        aria-expanded={expanded}
        onClick={(event) => {
          event.preventDefault();
          if (!expanded) setPresent(true);
          setExpanded(!expanded);
        }}
      >
        {question}
        <Plus size={19} aria-hidden="true" />
      </summary>
      <motion.div
        className="faq-answer"
        inert={!expanded}
        aria-hidden={!expanded}
        initial={false}
        animate={{ height: expanded ? "auto" : 0, opacity: expanded ? 1 : 0 }}
        transition={{
          height: { duration: enabled ? 0.34 : 0 },
          opacity: { duration: enabled ? 0.22 : 0 },
        }}
        onAnimationComplete={() => {
          if (!expanded) setPresent(false);
        }}
      >
        <p>{answer}</p>
      </motion.div>
    </details>
  );
}
interface CommunityFooterProps {
  onOpenFeedbackModal?: () => void;
}
export function CommunityFooter({ onOpenFeedbackModal }: CommunityFooterProps) {
  return (
    <>
      <section id="faq" className="section-space faq-section">
        <div className="landing-container faq-grid">
          <Reveal>
            <span className="eyebrow">MẸ HỎI, MAMIHUB ĐÁP</span>
            <h2>
              <RevealLine>Một chút giải đáp,</RevealLine>
              <RevealLine delay={0.1}>
                <span>thêm phần an tâm.</span>
              </RevealLine>
            </h2>
            <p>Còn điều gì mẹ muốn chia sẻ?</p>
            <button className="text-link" onClick={onOpenFeedbackModal}>
              Góp ý cùng tụi mình <ArrowRight size={17} />
            </button>
          </Reveal>
          <Reveal className="faq-list" delay={0.1}>
            {faqs.map((faq, index) => (
              <FaqItem
                key={faq.question}
                question={faq.question}
                answer={faq.answer}
                defaultOpen={index === 0}
              />
            ))}
          </Reveal>
        </div>
      </section>
      <footer id="footer" className="site-footer">
        <div className="landing-container">
          <Reveal className="footer-top">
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
          </Reveal>
          <Reveal className="footer-bottom" delay={0.1}>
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
          </Reveal>
        </div>
      </footer>
    </>
  );
}
