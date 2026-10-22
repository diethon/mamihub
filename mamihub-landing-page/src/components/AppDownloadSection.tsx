import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Reveal } from "../motion/Reveal";
import { useMotionPreferences } from "../motion/preferences";
import {
  ArrowUpRight,
  Download,
  Heart,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
interface AppDownloadSectionProps {
  onOpenDownloadModal?: () => void;
}
export function AppDownloadSection({
  onOpenDownloadModal,
}: AppDownloadSectionProps) {
  const ref = useRef<HTMLElement>(null);
  const { enabled, rich } = useMotionPreferences();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const phoneY = useTransform(scrollYProgress, [0, 1], [18, -18]);
  const downloadUrl = import.meta.env.VITE_APP_DOWNLOAD_URL || "";
  return (
    <section ref={ref} id="download" className="download-section">
      <div className="landing-container">
        <motion.div
          className="download-card"
          initial={enabled ? { opacity: 0, y: 24 } : false}
          whileInView={{ opacity: 1, y: 0 }}
          animate={!enabled ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: enabled ? 0.85 : 0 }}
        >
          <Reveal className="download-copy" delay={0.1}>
            <span className="eyebrow">
              <Smartphone size={16} /> MAMIHUB LUÔN Ở BÊN MẸ
            </span>
            <h2>
              Tủ đồ nhỏ của bé.
              <br />
              Cả một <span>cộng đồng</span>
              <br />
              trong tay mẹ.
            </h2>
            <p>
              Mang Mamihub theo cùng mẹ. Khám phá đồ cho bé, quản lý tin đăng và
              theo dõi đơn hàng ngay trên điện thoại.
            </p>
            <div className="action-row">
              <button
                className="button-primary"
                onClick={() =>
                  downloadUrl
                    ? window.location.assign(downloadUrl)
                    : onOpenDownloadModal?.()
                }
              >
                <Download size={18} /> Tải ứng dụng Android{" "}
                <ArrowUpRight size={17} />
              </button>
            </div>
            <small>
              {downloadUrl
                ? "Tệp cài đặt APK dành cho Android."
                : "Bản thử nghiệm · Xem thông tin cài đặt và tình trạng phát hành."}
            </small>
          </Reveal>
          <motion.div
            className="download-visual"
            style={{ y: rich ? phoneY : 0 }}
          >
            <motion.div
              className="phone-entrance"
              initial={
                enabled
                  ? { opacity: 0, y: rich ? 44 : 20, rotate: rich ? -5 : -2 }
                  : false
              }
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              animate={!enabled ? { opacity: 1, y: 0, rotate: 0 } : undefined}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: enabled ? 1.1 : 0,
                delay: enabled ? 0.12 : 0,
              }}
            >
              <div
                className="phone-preview"
                aria-label="Minh họa giao diện Mamihub"
              >
                <div className="phone-speaker" />
                <div className="phone-greeting">
                  Chào mẹ, <Heart size={17} />
                </div>
                <h3>
                  Hôm nay bé
                  <br />
                  cần gì nhỉ?
                </h3>
                <div className="phone-search">Tìm món đồ cho bé…</div>
                <div className="phone-banner">
                  Đồ còn xinh.
                  <br />
                  <strong>Thêm hành trình mới.</strong>
                  <img
                    src="/assets/brand/3d/Tho.webp"
                    alt=""
                    width="90"
                    height="90"
                    loading="lazy"
                  />
                </div>
                <div className="phone-label">Một chút đáng yêu cho bé</div>
                <div className="phone-products">
                  <div>
                    <img
                      src="/assets/brand/3d/Xeday.webp"
                      alt=""
                      width="90"
                      height="90"
                      loading="lazy"
                    />
                    <span>Cùng bé khám phá</span>
                  </div>
                  <div>
                    <img
                      src="/assets/brand/3d/Ao.webp"
                      alt=""
                      width="90"
                      height="90"
                      loading="lazy"
                    />
                    <span>Mặc xinh mỗi ngày</span>
                  </div>
                </div>
                <div className="phone-nav">
                  <ShoppingBag size={18} />
                  <Heart size={18} />
                  <Smartphone size={18} />
                </div>
                <span className="preview-label">Giao diện minh họa</span>
              </div>
            </motion.div>
            <motion.div
              className="phone-sticker"
              initial={enabled ? { opacity: 0 } : false}
              whileInView={{ opacity: 1 }}
              animate={!enabled ? { opacity: 1 } : undefined}
              viewport={{ once: true }}
              transition={{
                duration: enabled ? 0.6 : 0,
                delay: enabled ? 0.65 : 0,
              }}
            >
              <Heart fill="currentColor" size={19} /> Từ mẹ, đến mẹ.
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
