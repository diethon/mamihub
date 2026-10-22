import {
  ArrowDown,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { motion } from "motion/react";
import { marketplaceUrl } from "../config";
interface InteractiveHeroProps {
  onOpenDownloadModal?: () => void;
}
export function InteractiveHero({ onOpenDownloadModal }: InteractiveHeroProps) {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="landing-container hero-grid">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, x: -32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7 }}
        >
          <span className="eyebrow">
            <span className="status-dot" /> Một vòng đời mới. Thêm một niềm vui.
          </span>
          <h1 id="hero-heading">
            Bé lớn từng ngày.
            <br />
            Đồ xinh{" "}
            <span>
              tiếp nối
              <br className="desktop-break" /> yêu thương.
            </span>
          </h1>
          <p>
            Đồ bé không dùng nữa, có thể là điều một gia đình khác đang cần.
            Cùng Mamihub mua và bán lại đồ mẹ & bé, nhẹ nhàng hơn cho mẹ, ý
            nghĩa hơn cho mỗi món đồ.
          </p>
          <div className="action-row">
            <a href={marketplaceUrl} className="button-primary">
              Vào chợ Mamihub <ArrowRight size={18} />
            </a>
            <a href="#showroom" className="button-secondary">
              <Sparkles size={18} /> Khám phá đồ cho bé
            </a>
          </div>
          <div className="hero-notes">
            <span>
              <ShieldCheck size={17} /> Tin đăng được kiểm duyệt
            </span>
            <span>
              <Store size={17} /> Một tài khoản, vừa mua vừa bán
            </span>
          </div>
        </motion.div>
        <motion.div
          className="hero-art"
          initial={{ opacity: 0, x: 32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.15 }}
          role="img"
          aria-label="Thỏ Mamihub cùng những món đồ đáng yêu dành cho bé"
        >
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <span className="art-spark spark-one">✦</span>
          <span className="art-spark spark-two">✦</span>
          <div className="art-caption">
            <Sparkles size={15} /> Đồ còn tốt, thương còn đầy
          </div>
          <img
            className="hero-rabbit"
            src="/assets/brand/3d/Tho.webp"
            alt=""
            fetchPriority="high"
            width="440"
            height="440"
          />
          <div className="art-item art-stroller">
            <img
              src="/assets/brand/3d/Xeday.webp"
              alt=""
              width="150"
              height="150"
            />
          </div>
          <div className="art-item art-shirt">
            <img
              src="/assets/brand/3d/Ao.webp"
              alt=""
              width="125"
              height="125"
            />
          </div>
          <div className="art-gift">
            <span>
              <Store size={20} />
            </span>
            <div>
              <strong>Đồ xinh tìm chủ mới</strong>
              <small>Gửi từ nhà mình, đến nhà bạn.</small>
            </div>
          </div>
          <span className="art-footnote">Đồ tốt viết tiếp câu chuyện ♡</span>
        </motion.div>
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
