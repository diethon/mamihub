import type { CategoryCardData } from "../../../types/content";
import { Icon } from "../../../components/common/Icon";
import { Link } from "react-router";
import { CategoryCard } from "../../../components/common/CategoryCard";
export function HomeCategories({
  categories,
}: {
  categories: CategoryCardData[];
}) {
  return (
    <section aria-labelledby="home-categories-title" className="max-w-[1200px] mx-auto px-4 py-7 sm:px-margin sm:py-9">
      <div className="flex items-end justify-between gap-4 mb-5 sm:mb-6">
        <div>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-action font-semibold">
            {"Khám phá nhanh"}
          </span>
          <h2 id="home-categories-title" className="mt-1 font-display text-2xl leading-tight font-semibold text-on-surface sm:text-[28px]">
            {"Danh mục sản phẩm"}
          </h2>
        </div>
        <Link
          className="shrink-0 whitespace-nowrap text-sm font-semibold text-action flex min-h-11 items-center gap-1 rounded-lg hover:underline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-4"
          to="/products"
        >
          <span>{"Xem tất cả"}</span>
          <Icon name="chevron_right" className="text-[16px]" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {[...categories].sort((a, b) => Number(Boolean(a.empty)) - Number(Boolean(b.empty))).map((data) => (
          <CategoryCard key={data.id} data={data} />
        ))}
      </div>
      <div className="mt-3 text-right">
        <a href="/credits/category-images.html" className="inline-flex min-h-11 items-center text-xs text-on-surface-variant underline decoration-border underline-offset-4 hover:text-action">Nguồn ảnh</a>
      </div>
    </section>
  );
}
