import { useState } from "react";
import type { CategoryCardData } from "../../types/content";
import { Icon } from "./Icon";
import { Link } from "react-router";

export function CategoryCard({ data }: { data: CategoryCardData }) {
  const [failedImage, setFailedImage] = useState<string>();
  const hasImage = data.image && failedImage !== data.image;
  return (
    <Link
      className={`category-card group flex ${data.empty ? "opacity-60" : ""} min-w-0 flex-col items-center rounded-[22px] border border-border/60 bg-white px-3 py-5 text-center font-sans outline-none transition-[transform,box-shadow,border-color] duration-[225ms] hover:border-primary/35 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 motion-safe:hover:-translate-y-[3px] sm:px-4 sm:py-6 motion-reduce:transition-none`}
      to={data.href}
      data-category-id={data.id}
    >
      <div className="category-image mb-3 flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[20px] p-1.5 lg:mb-4 lg:size-[88px]" data-tone={data.imageBackground ?? "pink"}>
        {hasImage ? (
          <img
            src={data.image}
            alt={data.imageAlt ?? data.name}
            width={88}
            height={88}
            loading="lazy"
            decoding="async"
            className={`size-full rounded-[15px] transition-transform duration-[225ms] motion-safe:group-hover:scale-[1.03] motion-reduce:transition-none ${data.imageClassName ?? "object-cover"}`}
            onError={() => setFailedImage(data.image)}
          />
        ) : (
          <Icon name={data.icon} className="size-7 text-action" aria-hidden="true" />
        )}
      </div>
      <span className="flex min-h-10 items-center justify-center text-balance text-sm leading-5 font-semibold text-on-surface transition-colors duration-[225ms] group-hover:text-action sm:min-h-12 sm:text-base sm:leading-6 lg:min-h-6 motion-reduce:transition-none">
        {data.name}
      </span>
      <span className="mt-1 text-[13px] leading-5 text-on-surface-variant">
        {data.listingCount}
      </span>
    </Link>
  );
}
