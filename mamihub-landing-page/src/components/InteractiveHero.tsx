import { useRef } from "react";
import {
  ArrowDown,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { motion, useInView, useScroll, useTransform } from "motion/react";
import { marketplaceUrl } from "../config";
import { useMotionPreferences } from "../motion/preferences";
import { RevealLine } from "../motion/Reveal";
import { usePointerDepth } from "../motion/usePointerDepth";

interface InteractiveHeroProps {
  onOpenDownloadModal?: () => void;
}
export function InteractiveHero({ onOpenDownloadModal }: InteractiveHeroProps) {
  const ref = useRef<HTMLElement>(null);
  const { enabled, rich } = useMotionPreferences();
  const inView = useInView(ref);
  const { x, y, ...pointer } = usePointerDepth(8);
  const strollerX = useTransform(x, (value) => -value * 1.5);
  const strollerY = useTransform(y, (value) => -value);
  const shirtX = useTransform(x, (value) => value * 1.6);
  const shirtY = useTransform(y, (value) => value * 1.2);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const artY = useTransform(scrollYProgress, [0, 1], [0, -30]);
  const entrance = (delay: number) => ({
    initial: enabled ? { opacity: 0, y: 14 } : (false as const),
    animate: { opacity: 1, y: 0 },
    transition: { duration: enabled ? 0.8 : 0, delay: enabled ? delay : 0 },
  });
  return (
    <section
      ref={ref}
      id="home"
      className="hero"
      aria-labelledby="hero-heading"
      {...pointer}
    >
      <div className="landing-container hero-grid">
        <div className="hero-copy">
          <motion.span className="eyebrow" {...entrance(0.03)}>
            <span className="status-dot" /> Một vòng đời mới. Thêm một niềm vui.
          </motion.span>
          <h1 id="hero-heading">
            <RevealLine hero>Bé lớn từng ngày.</RevealLine>
            <RevealLine hero delay={0.13}>
              Đồ xinh{" "}
              <span>
                tiếp nối
                <br className="desktop-break" /> yêu thương.
              </span>
            </RevealLine>
          </h1>
          <motion.p {...entrance(0.28)}>
            Đồ bé không dùng nữa, có thể là điều một gia đình khác đang cần.
            Cùng Mamihub mua và bán lại đồ mẹ & bé, nhẹ nhàng hơn cho mẹ, ý
            nghĩa hơn cho mỗi món đồ.
          </motion.p>
          <motion.div className="action-row" {...entrance(0.46)}>
            <a href={marketplaceUrl} className="button-primary">
              Vào chợ Mamihub <ArrowRight size={18} />
            </a>
            <a href="#showroom" className="button-secondary">
              <Sparkles size={18} /> Khám phá đồ cho bé
            </a>
          </motion.div>
          <motion.div className="hero-notes" {...entrance(0.59)}>
            <span>
              <ShieldCheck size={17} /> Tin đăng được kiểm duyệt
            </span>
            <span>
              <Store size={17} /> Một tài khoản, vừa mua vừa bán
            </span>
          </motion.div>
        </div>
        <div
          className="hero-art"
          data-active={enabled && rich && inView}
          role="img"
          aria-label="Thỏ Mamihub cùng những món đồ đáng yêu dành cho bé"
        >
          <motion.div className="hero-art-stage" style={{ y: rich ? artY : 0 }}>
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <span className="art-spark spark-one">✦</span>
            <span className="art-spark spark-two">✦</span>
            <motion.div
              className="art-caption"
              initial={enabled ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ delay: enabled ? 0.7 : 0 }}
            >
              <Sparkles size={15} /> Đồ còn tốt, thương còn đầy
            </motion.div>
            <div className="hero-rabbit">
              <motion.div
                className="hero-parallax"
                style={{ x: rich ? x : 0, y: rich ? y : 0 }}
              >
                <motion.div
                  className="mascot-entrance"
                  initial={enabled ? { opacity: 0, scale: 0.88 } : false}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    duration: enabled ? 1.1 : 0,
                    delay: enabled ? 0.18 : 0,
                  }}
                >
                  <img
                    className="floating-object mascot-float"
                    src="/assets/brand/3d/Tho.webp"
                    alt=""
                    fetchPriority="high"
                    width="440"
                    height="440"
                  />
                </motion.div>
              </motion.div>
            </div>
            <div className="art-item art-stroller">
              <motion.div
                className="hero-parallax"
                style={{ x: rich ? strollerX : 0, y: rich ? strollerY : 0 }}
              >
                <img
                  className="floating-object stroller-float"
                  src="/assets/brand/3d/Xeday.webp"
                  alt=""
                  width="150"
                  height="150"
                />
              </motion.div>
            </div>
            <div className="art-item art-shirt">
              <motion.div
                className="hero-parallax"
                style={{ x: rich ? shirtX : 0, y: rich ? shirtY : 0 }}
              >
                <img
                  className="floating-object shirt-float"
                  src="/assets/brand/3d/Ao.webp"
                  alt=""
                  width="125"
                  height="125"
                />
              </motion.div>
            </div>
            <motion.div
              className="art-gift"
              initial={enabled ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ delay: enabled ? 0.85 : 0 }}
            >
              <span>
                <Store size={20} />
              </span>
              <div>
                <strong>Đồ xinh tìm chủ mới</strong>
                <small>Gửi từ nhà mình, đến nhà bạn.</small>
              </div>
            </motion.div>
            <span className="art-footnote">Đồ tốt viết tiếp câu chuyện ♡</span>
          </motion.div>
        </div>
      </div>
      <div className="landing-container hero-bottom">
        <span>MUA BÁN TỬ TẾ · TIẾP NỐI YÊU THƯƠNG</span>
        <a href="#story">
          Làm quen với Mamihub <ArrowDown size={15} />
        </a>
        {onOpenDownloadModal && (
          <button onClick={onOpenDownloadModal}>
            Khám phá ứng dụng <ArrowRight size={15} />
          </button>
        )}
      </div>
    </section>
  );
}
