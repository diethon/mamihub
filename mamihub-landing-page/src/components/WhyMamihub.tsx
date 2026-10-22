import { m } from "motion/react";
import { Divider, Reveal, RevealLine } from "../motion/Reveal";
import { useMotionPreferences } from "../motion/preferences";
import { revealViewport } from "../motion/revealTiming";
import { HeartHandshake, ShieldCheck, UserRound } from "lucide-react";
export function WhyMamihub() {
  const { enabled } = useMotionPreferences();
  return (
    <section id="why" className="section-space why-section">
      <div className="landing-container why-grid">
        <div>
          <span className="eyebrow">AN TÂM TỪ NHỮNG ĐIỀU NHỎ</span>
          <h2>
            <RevealLine>Mẹ cần tiện lợi.</RevealLine>
            <RevealLine from="right" delay={0.1}>
              <span>MamiHub chọn tử tế.</span>
            </RevealLine>
          </h2>
          <Reveal delay={0.15}>
            <p>
              Một không gian mua bán lại đồ mẹ và bé được xây dựng dành cho các
              gia đình có con nhỏ.
            </p>
          </Reveal>
        </div>
        <div className="why-list">
          {[
            {
              icon: ShieldCheck,
              title: "Tin đăng có kiểm duyệt",
              text: "Tin được quản trị viên xem xét trước khi hiển thị công khai. Mẹ vẫn nên đọc kỹ mô tả và kiểm tra sản phẩm khi nhận.",
            },
            {
              icon: UserRound,
              title: "Một tài khoản, nhiều kết nối",
              text: "Vừa tìm đồ cho con, vừa đăng bán những món đồ gia đình không còn dùng.",
            },
            {
              icon: HeartHandshake,
              title: "Đồ còn tốt, dùng thêm lâu",
              text: "Món đồ không còn vừa với bé có thể tiếp tục đồng hành cùng một gia đình khác, thay vì nằm quên trong tủ.",
            },
          ].map((item, index) => (
            <article key={item.title}>
              <m.span
                className="why-icon"
                initial={enabled ? { opacity: 0.8, scale: 0.94 } : false}
                whileInView={{ opacity: 1, scale: 1 }}
                animate={!enabled ? { opacity: 1, scale: 1 } : undefined}
                viewport={revealViewport}
                transition={{
                  duration: enabled ? 0.45 : 0,
                  delay: enabled ? index * 0.06 : 0,
                }}
              >
                <item.icon size={23} />
              </m.span>
              <Reveal from="right" delay={index * 0.06}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </Reveal>
              <Divider />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
