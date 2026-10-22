import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { marketplaceUrl } from "../config";
const categories = [
  {
    name: "Cùng bé đi muôn nơi",
    category: "XE ĐẨY & ĐỒ DÙNG",
    description: "Cho những chuyến đi nhỏ và kỷ niệm lớn.",
    image: "Xeday",
    className: "category-stroller",
  },
  {
    name: "Mặc xinh mỗi ngày",
    category: "QUẦN ÁO & PHỤ KIỆN",
    description: "Những bộ đồ đáng yêu, sẵn sàng đón bạn nhỏ mới.",
    image: "Ao",
    className: "category-clothes",
  },
  {
    name: "Chơi vui, lớn khôn",
    category: "ĐỒ CHƠI CHO BÉ",
    description: "Thêm một người bạn cho giờ chơi của bé.",
    image: "Ngua",
    className: "category-toys",
  },
  {
    name: "Chăm chút mỗi ngày",
    category: "ĐỒ DÙNG HẰNG NGÀY",
    description: "Những món đồ đồng hành trong nhịp sống của mẹ và bé.",
    image: "Binhsua",
    className: "category-daily",
  },
  {
    name: "Những bước chân đầu",
    category: "GIÀY & PHỤ KIỆN",
    description: "Một đôi giày nhỏ, thêm bao điều mới để khám phá.",
    image: "Giay",
    className: "category-shoes",
  },
];
export function ProductWorld() {
  const trackRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () =>
      setEdges({
        start: track.scrollLeft <= 2,
        end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 2,
      });
    update();
    track.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(track);
    return () => {
      track.removeEventListener("scroll", update);
      resize.disconnect();
    };
  }, []);
  const slide = (direction: number) => {
    const track = trackRef.current;
    const card = track?.firstElementChild;
    if (!track || !card) return;
    track.scrollBy({
      left: direction * (card.getBoundingClientRect().width + 20),
      behavior: reducedMotion ? "instant" : "smooth",
    });
  };
  return (
    <section id="showroom" className="section-space showroom-section">
      <div className="landing-container">
        <motion.div
          className="section-heading"
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
        >
          <div>
            <span className="eyebrow">NHỮNG MÓN ĐỒ, NHỮNG HÀNH TRÌNH</span>
            <h2>
              Một thế giới nhỏ.
              <br />
              <span>Đủ đầy cho bé yêu.</span>
            </h2>
          </div>
          <div className="slider-heading">
            <p>Lướt một chút, tìm thêm điều đáng yêu.</p>
            <div className="slider-controls">
              <button
                aria-label="Danh mục trước"
                aria-controls="category-track"
                disabled={edges.start}
                onClick={() => slide(-1)}
              >
                <ArrowLeft size={19} />
              </button>
              <button
                aria-label="Danh mục tiếp theo"
                aria-controls="category-track"
                disabled={edges.end}
                onClick={() => slide(1)}
              >
                <ArrowRight size={19} />
              </button>
            </div>
          </div>
        </motion.div>
        <div
          ref={trackRef}
          id="category-track"
          className="category-track"
          role="region"
          aria-label="Khám phá danh mục — vuốt ngang hoặc dùng nút chuyển"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              slide(event.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          {categories.map((item, index) => (
            <article
              key={item.image}
              className={`category-card ${item.className}`}
            >
              <div className="category-top">
                <span>{item.category}</span>
                <span className="category-number">0{index + 1}</span>
              </div>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <img
                src={`/assets/brand/3d/${item.image}.webp`}
                alt={item.category.toLocaleLowerCase("vi")}
                loading="lazy"
                width="240"
                height="240"
              />
              <a href={marketplaceUrl}>
                Khám phá trên website <ArrowUpRight size={18} />
              </a>
            </article>
          ))}
        </div>
        <div className="slider-footnote">
          <span>Đồ còn tốt, sẵn sàng cho hành trình tiếp theo.</span>
          <a className="text-link" href={marketplaceUrl}>
            Xem đồ trên Mamihub <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
