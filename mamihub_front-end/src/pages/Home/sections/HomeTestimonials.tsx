import { useState } from "react";
import type { ReviewCardData } from "../../../types/content";
import { Icon } from "../../../components/common/Icon";
import { ReviewCard } from "../../../components/common/ReviewCard";
export function HomeTestimonials({
  testimonials,
}: {
  testimonials: ReviewCardData[];
}) {
  const [offset, setOffset] = useState(0);
  const visible = [
    ...testimonials.slice(offset),
    ...testimonials.slice(0, offset),
  ];
  return (
    <section className="max-w-[1200px] mx-auto px-margin py-space-lg">
      <div className="flex items-center justify-between mb-space-md">
        <div>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold">
            {"Chia sẻ từ cộng đồng"}
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold font-display">
            {"Mẹ bỉm nói gì về Mamihub"}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button disabled={testimonials.length < 2}
            aria-label="Lùi"
            className="w-9 h-9 rounded-full bg-surface-container-high hover:bg-secondary-container text-on-surface flex items-center justify-center transition-colors"
            type="button"
            onClick={() =>
              setOffset(
                (value) =>
                  (value - 1 + testimonials.length) % testimonials.length,
              )
            }
          >
            <Icon name="chevron_left" className="text-[20px]" />
          </button>
          <button disabled={testimonials.length < 2}
            aria-label="Tiến"
            className="w-9 h-9 rounded-full bg-surface-container-high hover:bg-secondary-container text-on-surface flex items-center justify-center transition-colors"
            type="button"
            onClick={() =>
              setOffset((value) => (value + 1) % testimonials.length)
            }
          >
            <Icon name="chevron_right" className="text-[20px]" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {visible.map((data) => (
          <ReviewCard key={data.id} data={data} />
        ))}
      </div>
    </section>
  );
}
