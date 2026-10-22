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
  const downloadUrl = import.meta.env.VITE_APP_DOWNLOAD_URL || "";
  return (
    <section id="download" className="download-section">
      <div className="landing-container">
        <div className="download-card">
          <div className="download-copy">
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
          </div>
          <div className="download-visual">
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
            <div className="phone-sticker">
              <Heart fill="currentColor" size={19} /> Từ mẹ, đến mẹ.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
