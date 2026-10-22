import { useRef } from "react";
import { ArrowUpRight, Store, Leaf, ShoppingBag } from "lucide-react";
import { m, useScroll, useTransform } from "motion/react";
import { Divider, Reveal, RevealLine } from "../motion/Reveal";
import { useMotionPreferences } from "../motion/preferences";
export function BrandStory() {
  const ref = useRef<HTMLElement>(null);
  const { rich } = useMotionPreferences();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const iconY = useTransform(scrollYProgress, [0, 1], [10, -10]);
  return (
    <section ref={ref} id="story" className="section-space story-section">
      <div className="landing-container story-grid">
        <div>
          <Reveal>
            <span className="eyebrow">CHUYỆN NHỎ CỦA MamiHub</span>
          </Reveal>
          <h2>
            <RevealLine>Món đồ rồi sẽ cũ.</RevealLine>
            <RevealLine from="right" delay={0.1}>
              <span>Yêu thương thì không.</span>
            </RevealLine>
          </h2>
        </div>
        <div className="story-copy">
          <Reveal from="right" delay={0.08}>
            <p>
              Chiếc xe đẩy của những chuyến đi đầu tiên. Bộ áo bé chỉ vừa mặc
              vài lần. Bé lớn nhanh, nhưng những món đồ ấy vẫn còn nhiều hành
              trình phía trước.
            </p>
          </Reveal>
          <Reveal from="right" delay={0.17}>
            <p>
              MamiHub kết nối các gia đình để đồ còn tốt được dùng tiếp, mẹ tiết
              kiệm hơn và những điều tử tế được sẻ chia.
            </p>
          </Reveal>
          <Reveal from="right" delay={0.24}>
            <a className="text-link" href="#how-it-works">
              Một khởi đầu thật đơn giản <ArrowUpRight size={17} />
            </a>
          </Reveal>
        </div>
      </div>
      <div className="landing-container values-strip">
        <Divider />
        {[
          {
            Icon: ShoppingBag,
            title: "Nhẹ chi phí",
            text: "Tìm đồ phù hợp với ngân sách",
          },
          {
            Icon: Store,
            title: "Thêm kết nối",
            text: "Kết nối gia đình với gia đình",
          },
          {
            Icon: Leaf,
            title: "Thêm vòng đời",
            text: "Dùng tiếp đồ tốt, bớt lãng phí",
          },
        ].map(({ Icon, title, text }, i) => (
          <Reveal key={title} delay={i * 0.09}>
            <m.div className="value-icon" style={{ y: rich ? iconY : 0 }}>
              <Icon aria-hidden="true" />
            </m.div>
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
