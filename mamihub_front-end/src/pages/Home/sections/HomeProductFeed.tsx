import { useState } from "react";
import type { HomeProductFeedData } from "../../../types/screens";
import type { ProductCardData } from "../../../types/cards";
import { Icon } from "../../../components/common/Icon";
import { ProductCard } from "../../../components/product/ProductCard";
import { useDemo } from '../../../context/DemoContext';
export function HomeProductFeed({
  data,
  homeProducts,
}: {
  data: HomeProductFeedData;
  homeProducts: ProductCardData[];
}) {
  const [tab, setTab] = useState("ALL");
  const { mode } = useDemo();
  const visible = homeProducts.filter(
    (item) => tab !== "NEAR" || (item.product.distanceKm ?? Infinity) < 5,
  );
  if (tab === "NEWEST")
    visible.sort(
      (a, b) =>
        Date.parse(b.product.createdAt) - Date.parse(a.product.createdAt),
    );
  if (tab === "PRICE") visible.sort((a, b) => a.price - b.price);
  return (
    <section className="max-w-[1200px] mx-auto px-margin py-space-lg">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-space-md">
        <div>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold">
            {"Gợi ý hôm nay"}
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold font-display">
            {"Sản phẩm dành cho bạn"}
          </h2>
        </div>
        <div
          className="inline-flex p-1 bg-surface-container rounded-full stitch-space-x-1"
          id="feed-filter-tabs"
        >
          <button
            className="feed-tab px-4 py-1.5 rounded-full font-label-md text-label-md bg-surface-container-lowest text-primary shadow-xs font-semibold transition-all"
            type="button"
            aria-pressed={tab === "ALL"}
            onClick={() => setTab("ALL")}
          >
            {"Tất cả"}
          </button>
          <button
            className="feed-tab px-4 py-1.5 rounded-full font-label-md text-label-md text-secondary hover:text-on-surface transition-all"
            type="button"
            aria-pressed={tab === "NEAR"}
            onClick={() => setTab("NEAR")}
            disabled={mode === 'api'}
          >
            {"Gần bạn"}
          </button>
          <button
            className="feed-tab px-4 py-1.5 rounded-full font-label-md text-label-md text-secondary hover:text-on-surface transition-all"
            type="button"
            aria-pressed={tab === "NEWEST"}
            onClick={() => setTab("NEWEST")}
          >
            {"Mới đăng"}
          </button>
          <button
            className="feed-tab px-4 py-1.5 rounded-full font-label-md text-label-md text-secondary hover:text-on-surface transition-all"
            type="button"
            aria-pressed={tab === "PRICE"}
            onClick={() => setTab("PRICE")}
          >
            {"Giá tốt"}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
        {!visible.length && (
          <p
            role="status"
            className="col-span-full p-4 text-center text-secondary"
          >
            Chưa có sản phẩm trong nhóm này.
          </p>
        )}
        {visible.map((data) => (
          <ProductCard key={data.id} data={data} />
        ))}
      </div>
      <div className="flex justify-center mt-space-lg">
        <button
          className="px-8 py-3 bg-surface-container-low text-primary rounded-full font-label-lg text-label-lg font-semibold hover:bg-secondary-container transition-all flex items-center gap-2"
          type="button"
          data-demo-action="navigate"
          data-demo-id={"/products"}
        >
          <span>
            {mode === 'api' ? 'Xem tất cả sản phẩm' : "Xem thêm " +
              String(data.nearbyListingCountLabel) +
              "+ sản phẩm quanh bạn"}
          </span>
          <Icon name="expand_more" className="text-[18px]" />
        </button>
      </div>
    </section>
  );
}
