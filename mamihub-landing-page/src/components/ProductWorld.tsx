import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Reveal, RevealLine } from "../motion/Reveal";
import { useMotionPreferences } from "../motion/preferences";
import { usePointerDepth } from "../motion/usePointerDepth";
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
function ProductCard({
  item,
  index,
  progress,
}: {
  item: (typeof categories)[number];
  index: number;
  progress: MotionValue<number>;
}) {
  const { enabled, rich } = useMotionPreferences();
  const { x, y, ...pointer } = usePointerDepth(3);
  const imageY = useTransform(progress, [0, 1], [10 + index, -10 - index]);
  const tiltX = useTransform(y, (value) => -value);
  return (
    <motion.article
      className={`category-card ${item.className}`}
      {...pointer}
      initial={enabled ? { opacity: 0, y: rich ? 20 : 12 } : false}
      whileInView={{ opacity: 1, y: 0 }}
      animate={!enabled ? { opacity: 1, y: 0 } : undefined}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: enabled ? 0.65 : 0,
        delay: enabled ? (index % 3) * 0.08 : 0,
      }}
      whileHover={rich ? "hover" : undefined}
      variants={{ hover: { y: -4 }, rest: { y: 0 } }}
    >
      <div className="category-top">
        <span>{item.category}</span>
        <span className="category-number">0{index + 1}</span>
      </div>
      <h3>{item.name}</h3>
      <p>{item.description}</p>
      <motion.div className="product-visual" style={{ y: rich ? imageY : 0 }}>
        <motion.img
          src={`/assets/brand/3d/${item.image}.webp`}
          alt={item.category.toLocaleLowerCase("vi")}
          loading="lazy"
          width="240"
          height="240"
          style={{ rotateX: rich ? tiltX : 0, rotateY: rich ? x : 0 }}
          variants={{
            hover: { scale: 1.045, rotate: -2, y: -5 },
            rest: { scale: 1, rotate: 0, y: 0 },
          }}
          transition={{ duration: 0.4 }}
        />
      </motion.div>
      <a href={marketplaceUrl}>
        Khám phá trên website <ArrowUpRight size={18} />
      </a>
    </motion.article>
  );
}

export function ProductWorld() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const targetLeft = useRef(0);
  const strideRef = useRef(0);
  const { enabled } = useMotionPreferences();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const { scrollXProgress } = useScroll({ container: trackRef });
  const [position, setPosition] = useState({
    start: true,
    end: false,
    index: 1,
    count: 1,
  });
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let limit = 0;
    const update = () => {
      const end = track.scrollLeft >= limit - 2;
      const count = Math.max(1, Math.ceil(limit / strideRef.current) + 1);
      const next = {
        start: track.scrollLeft <= 2,
        end,
        index: end
          ? count
          : Math.min(
              count,
              Math.round(track.scrollLeft / strideRef.current) + 1,
            ),
        count,
      };
      setPosition((previous) =>
        previous.start === next.start &&
        previous.end === next.end &&
        previous.index === next.index &&
        previous.count === next.count
          ? previous
          : next,
      );
    };
    const measure = () => {
      strideRef.current =
        (track.firstElementChild?.getBoundingClientRect().width || 1) + 20;
      limit = Math.max(0, track.scrollWidth - track.clientWidth);
      targetLeft.current = track.scrollLeft;
      update();
    };
    const resetTarget = () => {
      targetLeft.current = track.scrollLeft;
    };
    measure();
    track.addEventListener("scroll", update, { passive: true });
    track.addEventListener("wheel", resetTarget, { passive: true });
    track.addEventListener("pointerdown", resetTarget);
    track.addEventListener("scrollend", resetTarget);
    const resize = new ResizeObserver(measure);
    resize.observe(track);
    return () => {
      track.removeEventListener("scroll", update);
      track.removeEventListener("wheel", resetTarget);
      track.removeEventListener("pointerdown", resetTarget);
      track.removeEventListener("scrollend", resetTarget);
      resize.disconnect();
    };
  }, []);
  const slide = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    targetLeft.current = Math.max(
      0,
      Math.min(
        track.scrollWidth - track.clientWidth,
        targetLeft.current + direction * strideRef.current,
      ),
    );
    track.scrollTo({
      left: targetLeft.current,
      behavior: enabled ? "smooth" : "instant",
    });
  };
  return (
    <section
      ref={sectionRef}
      id="showroom"
      className="section-space showroom-section"
    >
      <div className="landing-container">
        <div className="section-heading">
          <div>
            <Reveal>
              <span className="eyebrow">NHỮNG MÓN ĐỒ, NHỮNG HÀNH TRÌNH</span>
            </Reveal>
            <h2>
              <RevealLine>Một thế giới nhỏ.</RevealLine>
              <RevealLine delay={0.1}>
                <span>Đủ đầy cho bé yêu.</span>
              </RevealLine>
            </h2>
          </div>
          <Reveal className="slider-heading" delay={0.15}>
            <p>Lướt một chút, tìm thêm điều đáng yêu.</p>
            <div className="slider-controls">
              <button
                aria-label="Danh mục trước"
                aria-controls="category-track"
                disabled={position.start}
                onClick={() => slide(-1)}
              >
                <ArrowLeft size={19} />
              </button>
              <button
                aria-label="Danh mục tiếp theo"
                aria-controls="category-track"
                disabled={position.end}
                onClick={() => slide(1)}
              >
                <ArrowRight size={19} />
              </button>
            </div>
          </Reveal>
        </div>
        <div
          ref={trackRef}
          id="category-track"
          className="category-track"
          data-lenis-prevent-horizontal
          role="region"
          aria-label="Khám phá danh mục — vuốt ngang hoặc dùng nút chuyển"
          tabIndex={0}
          onKeyDown={(event) => {
            if (
              (event.key === "ArrowRight" || event.key === "ArrowLeft") &&
              event.target === event.currentTarget
            ) {
              event.preventDefault();
              slide(event.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          {categories.map((item, index) => (
            <ProductCard
              key={item.image}
              item={item}
              index={index}
              progress={scrollYProgress}
            />
          ))}
        </div>
        <div className="gallery-progress-row">
          <div className="gallery-progress" aria-hidden="true">
            <motion.span style={{ scaleX: scrollXProgress }} />
          </div>
          <span
            className="gallery-position"
            aria-label={`Vị trí xem ${position.index} trên ${position.count}`}
          >
            {String(position.index).padStart(2, "0")} /{" "}
            {String(position.count).padStart(2, "0")}
          </span>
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
