import { motion, useScroll, useMotionValueEvent } from "motion/react";
import { Reveal, RevealLine } from "../motion/Reveal";
import { useMotionPreferences } from "../motion/preferences";
import { revealViewport } from "../motion/revealTiming";
import { useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Search,
  ShoppingBag,
  Camera,
  ShieldCheck,
  Store,
} from "lucide-react";
const journeys = {
  buy: [
    {
      icon: Search,
      title: "Tìm món đồ phù hợp",
      text: "Khám phá tin đăng, lọc theo danh mục, giá và tình trạng sản phẩm.",
    },
    {
      icon: ShoppingBag,
      title: "Xem kỹ rồi đặt mua",
      text: "Đọc mô tả, xem hình ảnh và thêm món đồ muốn mua vào giỏ hàng.",
    },
    {
      icon: Check,
      title: "Theo dõi đơn của mẹ",
      text: "Kiểm tra thông tin đặt hàng và theo dõi đơn trong tài khoản của mình.",
    },
  ],
  sell: [
    {
      icon: Camera,
      title: "Chụp ảnh, kể về đồ",
      text: "Thêm ảnh thật, mô tả tình trạng và chọn mức giá phù hợp cho món đồ.",
    },
    {
      icon: ShieldCheck,
      title: "Gửi tin để kiểm duyệt",
      text: "Quản trị viên xem xét trước khi tin đăng được hiển thị công khai.",
    },
    {
      icon: Store,
      title: "Đón một người chủ mới",
      text: "Quản lý tin đăng và theo dõi đơn bán ngay trong tài khoản của mình.",
    },
  ],
};
export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const { enabled } = useMotionPreferences();
  const [activeStep, setActiveStep] = useState(0);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start .8", "end .35"],
  });
  useMotionValueEvent(scrollYProgress, "change", (value) =>
    setActiveStep(Math.min(2, Math.floor(value * 3))),
  );
  const [journey, setJourney] = useState<"buy" | "sell">("buy");
  return (
    <section id="how-it-works" className="section-space how-section">
      <div className="landing-container">
        <div className="center-heading">
          <span className="eyebrow">DỄ BẮT ĐẦU, DỄ KẾT NỐI</span>
          <h2>
            <RevealLine>Chỉ vài bước nhỏ.</RevealLine>
            <RevealLine delay={0.1}>
              <span>Thêm một hành trình vui.</span>
            </RevealLine>
          </h2>
        </div>
        <div
          className="journey-switch"
          role="group"
          aria-label="Chọn quy trình"
        >
          <button
            aria-pressed={journey === "buy"}
            onClick={() => setJourney("buy")}
          >
            <ShoppingBag size={17} /> Mình muốn mua
          </button>
          <button
            aria-pressed={journey === "sell"}
            onClick={() => setJourney("sell")}
          >
            <Store size={17} /> Mình muốn bán
          </button>
        </div>
        <div ref={ref} className="steps-grid" aria-live="polite">
          <div className="journey-connector" aria-hidden="true">
            <motion.span
              initial={enabled ? { scaleX: 0 } : false}
              whileInView={{ scaleX: 1 }}
              animate={!enabled ? { scaleX: 1 } : undefined}
              viewport={revealViewport}
              transition={{ duration: enabled ? 0.55 : 0 }}
            />
          </div>
          {journeys[journey].map((step, index) => (
            <motion.article
              key={step.title}
              className={`step-card ${activeStep === index ? "is-current" : ""}`}
              initial={enabled ? { y: 10 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              animate={!enabled ? { opacity: 1, y: 0 } : undefined}
              viewport={revealViewport}
              transition={{
                duration: enabled ? 0.45 : 0,
                delay: enabled ? index * 0.06 : 0,
              }}
            >
              <div className="step-top">
                <span>0{index + 1}</span>
                <step.icon size={25} />
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              {index < 2 && <ArrowRight className="step-arrow" size={20} />}
            </motion.article>
          ))}
        </div>
        <Reveal>
          <p className="journey-note">
            Một tài khoản để mua và đăng bán.{" "}
            <a href="#download">
              Bắt đầu cùng Mamihub <ArrowRight size={15} />
            </a>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
