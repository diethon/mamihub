import type { ListingFilters } from "../../../lib/filterProducts";
import { formatCurrency } from "../../../utils/formatCurrency";
import type { FilterSidebarData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { useDemo } from '../../../context/DemoContext';
import { MarketplaceFilters } from './MarketplaceFilters';
export function FilterSidebar({
  data,
  filters,
  onChange,
  onReset,
  onApply,
  giveaway = false,
}: {
  data: FilterSidebarData;
  filters: ListingFilters;
  onChange: (value: ListingFilters) => void;
  onReset: () => void;
  onApply: () => void;
  giveaway?: boolean;
}) {
  const { mode, categories } = useDemo();
  const marketplaceFilters = mode === 'api' ? <aside className="explore-sidebar min-w-0 rounded-[20px] border border-border/60 bg-surface p-5"><MarketplaceFilters filters={filters} onChange={onChange} onReset={onReset} giveaway={giveaway} /></aside> : null;
  if (marketplaceFilters) return marketplaceFilters;
  const toggle = (values: string[], value: string) =>
    values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value];
  return (
    <aside className="lg:col-span-4 bg-surface-container-lowest rounded-[18px] p-space-md shadow-xs stitch-space-y-space-md">
      <div className="flex items-center justify-between pb-space-xs">
        <div className="flex items-center gap-2">
          <Icon name="tune" className="text-primary text-[24px]" />
          <h2 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">
            {" Bộ lọc tìm kiếm "}
          </h2>
        </div>
        <button
          className="font-label-sm text-label-sm text-secondary hover:text-primary transition-colors underline cursor-pointer"
          id="reset-filter-btn"
          type="button"
          onClick={onReset}
        >
          {" Đặt lại "}
        </button>
      </div>
      <div className="stitch-space-y-space-xs">
        <h3 className="font-label-lg text-label-lg text-on-surface font-semibold flex items-center justify-between">
          <span>{"Danh mục sản phẩm"}</span>
          <Icon name="keyboard_arrow_up" className="text-outline text-[18px]" />
        </h3>
        <div className="stitch-space-y-2 pt-1 font-body-md text-body-md text-on-surface-variant">
          {mode === 'api' ? (categories ?? []).map(category => <label key={category.id} className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low"><span className="flex items-center gap-2.5"><input type="checkbox" checked={filters.categories.includes(category.id)} onChange={() => onChange({ ...filters, categories: toggle(filters.categories, category.id) })} className="w-4 h-4 accent-primary" />{category.name}</span><span className="text-xs text-outline">{category.listingCount}</span></label>) : <>
          <label className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low transition-colors cursor-pointer group">
            <span className="flex items-center gap-2.5">
              <input
                className="w-4 h-4 rounded text-primary-container accent-primary cursor-pointer"
                type="checkbox"
                checked={filters.categories.includes("category-xe-day")}
                onChange={() =>
                  onChange({
                    ...filters,
                    categories: toggle(filters.categories, "category-xe-day"),
                  })
                }
              />
              <span className="group-hover:text-primary transition-colors">
                {data.travelCategoryLabel}
              </span>
            </span>
            <span className="font-label-sm text-label-sm text-outline">
              {String(data.travelCount)}
            </span>
          </label>
          <label className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low transition-colors cursor-pointer group">
            <span className="flex items-center gap-2.5">
              <input
                className="w-4 h-4 rounded text-primary-container accent-primary cursor-pointer"
                type="checkbox"
                checked={filters.categories.includes("category-quan-ao-be")}
                onChange={() =>
                  onChange({
                    ...filters,
                    categories: toggle(
                      filters.categories,
                      "category-quan-ao-be",
                    ),
                  })
                }
              />
              <span className="group-hover:text-primary transition-colors">
                {data.clothingCategoryLabel}
              </span>
            </span>
            <span className="font-label-sm text-label-sm text-outline">
              {String(data.clothingCount)}
            </span>
          </label>
          <label className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low transition-colors cursor-pointer group">
            <span className="flex items-center gap-2.5">
              <input
                className="w-4 h-4 rounded text-primary-container accent-primary cursor-pointer"
                type="checkbox"
                checked={filters.categories.includes(
                  "category-thiet-bi-cho-be",
                )}
                onChange={() =>
                  onChange({
                    ...filters,
                    categories: toggle(
                      filters.categories,
                      "category-thiet-bi-cho-be",
                    ),
                  })
                }
              />
              <span className="group-hover:text-primary transition-colors">
                {data.equipmentCategoryLabel}
              </span>
            </span>
            <span className="font-label-sm text-label-sm text-outline">
              {String(data.equipmentCount)}
            </span>
          </label>
          <label className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low transition-colors cursor-pointer group">
            <span className="flex items-center gap-2.5">
              <input
                className="w-4 h-4 rounded text-primary-container accent-primary cursor-pointer"
                type="checkbox"
                checked={filters.categories.includes("category-ghe-an")}
                onChange={() =>
                  onChange({
                    ...filters,
                    categories: toggle(filters.categories, "category-ghe-an"),
                  })
                }
              />
              <span className="group-hover:text-primary transition-colors">
                {data.feedingCategoryLabel}
              </span>
            </span>
            <span className="font-label-sm text-label-sm text-outline">
              {String(data.feedingCount)}
            </span>
          </label>
          <label className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low transition-colors cursor-pointer group">
            <span className="flex items-center gap-2.5">
              <input
                className="w-4 h-4 rounded text-primary-container accent-primary cursor-pointer"
                type="checkbox"
                checked={filters.categories.includes(
                  "category-sua-va-dinh-duong",
                )}
                onChange={() =>
                  onChange({
                    ...filters,
                    categories: toggle(
                      filters.categories,
                      "category-sua-va-dinh-duong",
                    ),
                  })
                }
              />
              <span className="group-hover:text-primary transition-colors">
                {data.nutritionCategoryLabel}
              </span>
            </span>
            <span className="font-label-sm text-label-sm text-outline">
              {String(data.nutritionCount)}
            </span>
          </label>
          </>}
        </div>
      </div>
      <div className="stitch-space-y-space-xs pt-space-xs">
        <h3 className="font-label-lg text-label-lg text-on-surface font-semibold">
          {"Khoảng giá (VNĐ)"}
        </h3>
        <div className="px-1 pt-2">
          <input
            className="w-full accent-primary cursor-pointer h-1.5 bg-surface-container-highest rounded-lg"
            max="2500000"
            min="0"
            step="50000"
            type="range"
            value={filters.max}
            onChange={(event) =>
              onChange({ ...filters, max: Number(event.target.value) })
            }
          />
          <div className="flex justify-between font-label-sm text-label-sm text-outline mt-1">
            <span>{formatCurrency(data.minimumPrice, " đ")}</span>
            <span>{formatCurrency(data.maximumPrice, " đ")}</span>
            <span>
              {"" +
                formatCurrency(data.priceCeilingLabel, " đ").replace(
                  /( ?[đ₫])$/,
                  "+$1",
                ) +
                ""}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-space-xs pt-2">
          <div className="relative">
            <span className="absolute left-3 top-2.5 font-label-sm text-label-sm text-outline">
              {"Từ"}
            </span>
            <input
              className="w-full pl-8 pr-2 py-2 bg-surface-container-low rounded-xl font-label-md text-label-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-hidden transition-all"
              type="text"
              value={filters.min}
              onChange={(event) =>
                onChange({
                  ...filters,
                  min: Number(event.target.value.replace(/\D/g, "")),
                })
              }
            />
          </div>
          <div className="relative">
            <span className="absolute left-3 top-2.5 font-label-sm text-label-sm text-outline">
              {"Đến"}
            </span>
            <input
              className="w-full pl-8 pr-2 py-2 bg-surface-container-low rounded-xl font-label-md text-label-md text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container outline-hidden transition-all"
              type="text"
              value={filters.max}
              onChange={(event) =>
                onChange({
                  ...filters,
                  max: Number(event.target.value.replace(/\D/g, "")),
                })
              }
            />
          </div>
        </div>
      </div>
      <div className="stitch-space-y-space-xs pt-space-xs">
        <h3 className="font-label-lg text-label-lg text-on-surface font-semibold">
          {"Tình trạng đồ dùng"}
        </h3>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            className="px-3 py-1.5 rounded-full font-label-sm text-label-sm bg-secondary-container text-primary font-semibold transition-all"
            type="button"
            aria-pressed={filters.conditions.includes("NEW")}
            onClick={() =>
              onChange({
                ...filters,
                conditions: filters.conditions.includes("NEW")
                  ? filters.conditions.filter((value) => value !== "NEW")
                  : [...filters.conditions, "NEW"],
              })
            }
          >
            {data.newConditionLabel}
          </button>
          <button
            className="px-3 py-1.5 rounded-full font-label-sm text-label-sm bg-secondary-container text-primary font-semibold transition-all"
            type="button"
            aria-pressed={filters.conditions.includes("LIKE_NEW")}
            onClick={() =>
              onChange({
                ...filters,
                conditions: filters.conditions.includes("LIKE_NEW")
                  ? filters.conditions.filter((value) => value !== "LIKE_NEW")
                  : [...filters.conditions, "LIKE_NEW"],
              })
            }
          >
            {data.likeNewConditionLabel}
          </button>
          <button
            className="px-3 py-1.5 rounded-full font-label-sm text-label-sm bg-surface-container text-secondary hover:bg-secondary-container hover:text-primary transition-all"
            type="button"
            aria-pressed={filters.conditions.includes("GOOD")}
            onClick={() =>
              onChange({
                ...filters,
                conditions: filters.conditions.includes("GOOD")
                  ? filters.conditions.filter((value) => value !== "GOOD")
                  : [...filters.conditions, "GOOD"],
              })
            }
          >
            {data.goodConditionLabel}
          </button>
          <button
            className="px-3 py-1.5 rounded-full font-label-sm text-label-sm bg-surface-container text-secondary hover:bg-secondary-container hover:text-primary transition-all"
            type="button"
            aria-pressed={filters.conditions.includes("USED")}
            onClick={() =>
              onChange({
                ...filters,
                conditions: filters.conditions.includes("USED")
                  ? filters.conditions.filter((value) => value !== "USED")
                  : [...filters.conditions, "USED"],
              })
            }
          >
            {data.usedConditionLabel}
          </button>
        </div>
      </div>
      <div className="stitch-space-y-space-xs pt-space-xs">
        <h3 className="font-label-lg text-label-lg text-on-surface font-semibold">
          {"Khu vực"}
        </h3>
        <div className="stitch-space-y-2 font-body-md text-body-md text-on-surface-variant">
          <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-container-low cursor-pointer">
            <input
              className="accent-primary cursor-pointer"
              name="location"
              type="radio"
              checked={filters.location === "Hà Nội"}
              onChange={() => onChange({ ...filters, location: "Hà Nội" })}
            />
            <span className="text-on-surface font-medium">
              {data.hanoiLabel}
            </span>
          </label>
          <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-container-low cursor-pointer">
            <input
              className="accent-primary cursor-pointer"
              name="location"
              type="radio"
              checked={filters.location === "Hồ Chí Minh"}
              onChange={() => onChange({ ...filters, location: "Hồ Chí Minh" })}
            />
            <span>{data.hcmLabel}</span>
          </label>
          <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-container-low cursor-pointer">
            <input
              className="accent-primary cursor-pointer"
              name="location"
              type="radio"
              checked={filters.location === "Đà Nẵng"}
              onChange={() => onChange({ ...filters, location: "Đà Nẵng" })}
            />
            <span>{data.centralRegionLabel}</span>
          </label>
          <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-container-low cursor-pointer">
            <input
              className="accent-primary cursor-pointer"
              name="location"
              type="radio"
              checked={filters.location === ""}
              onChange={() => onChange({ ...filters, location: "" })}
            />
            <span>{data.nationwideLabel}</span>
          </label>
        </div>
      </div>
      <div className="stitch-space-y-space-xs pt-space-xs">
        <h3 className="font-label-lg text-label-lg text-on-surface font-semibold">
          {"Độ tin cậy người bán"}
        </h3>
        <div className="stitch-space-y-1.5 font-label-md text-label-md text-on-surface-variant">
          <label className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low cursor-pointer">
            <div className="flex items-center gap-2">
              <input
                className="accent-primary"
                type="checkbox"
                disabled={mode === 'api'}
                checked={filters.rating === 5}
                onChange={(event) =>
                  onChange({ ...filters, rating: event.target.checked ? 5 : 0 })
                }
              />
              <span className="flex items-center text-amber-500">
                <Icon
                  name="star"
                  className="text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <Icon
                  name="star"
                  className="text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <Icon
                  name="star"
                  className="text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <Icon
                  name="star"
                  className="text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <Icon
                  name="star"
                  className="text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
              </span>
              <span className="text-on-surface font-semibold text-label-sm">
                {"5 sao hoàn hảo"}
              </span>
            </div>
            <span className="font-label-sm text-outline">
              {mode === 'api' ? 'Ch?a h? tr?' : String(data.perfectRatingCount)}
            </span>
          </label>
          <label className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low cursor-pointer">
            <div className="flex items-center gap-2">
              <input
                className="accent-primary"
                type="checkbox"
                disabled={mode === 'api'}
                checked={filters.rating === 4.5}
                onChange={(event) =>
                  onChange({
                    ...filters,
                    rating: event.target.checked ? 4.5 : 0,
                  })
                }
              />
              <span className="flex items-center text-amber-500">
                <Icon
                  name="star"
                  className="text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <Icon
                  name="star"
                  className="text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <Icon
                  name="star"
                  className="text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <Icon
                  name="star"
                  className="text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <Icon name="star_half" className="text-[18px]" />
              </span>
              <span className="text-label-sm">{"Từ 4.5 sao"}</span>
            </div>
            <span className="font-label-sm text-outline">
              {mode === 'api' ? 'Ch?a h? tr?' : String(data.highRatingCount)}
            </span>
          </label>
        </div>
      </div>
      <div className="stitch-space-y-space-xs pt-space-xs">
        <h3 className="font-label-lg text-label-lg text-on-surface font-semibold">
          {"Hình thức giao nhận"}
        </h3>
        <div className="stitch-space-y-2 font-body-sm text-body-sm text-on-surface-variant">
          <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-container-low cursor-pointer">
            <input
              className="accent-primary"
              type="checkbox"
              disabled={mode === 'api'}
              checked={filters.delivery.includes("EXPRESS")}
              onChange={() =>
                onChange({
                  ...filters,
                  delivery: toggle(filters.delivery, "EXPRESS"),
                })
              }
            />
            <span className="flex items-center gap-1.5 text-on-surface font-medium">
              <Icon name="bolt" className="text-primary text-[18px]" />
              {" Hỏa tốc mẹ bầu (Nhận trong 2h) "}
            </span>
          </label>
          <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-container-low cursor-pointer">
            <input
              className="accent-primary"
              type="checkbox"
              disabled={mode === 'api'}
              checked={filters.delivery.includes("INSPECTION")}
              onChange={() =>
                onChange({
                  ...filters,
                  delivery: toggle(filters.delivery, "INSPECTION"),
                })
              }
            />
            <span>{"Đồng kiểm & Thử máy tại nhà"}</span>
          </label>
          <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-container-low cursor-pointer">
            <input
              className="accent-primary"
              type="checkbox"
              disabled={mode === 'api'}
              checked={filters.delivery.includes("PICKUP")}
              onChange={() =>
                onChange({
                  ...filters,
                  delivery: toggle(filters.delivery, "PICKUP"),
                })
              }
            />
            <span>{"Mẹ ghé xem trực tiếp"}</span>
          </label>
        </div>
      </div>
      <div className="pt-space-sm stitch-space-y-2">
        <button
          className="w-full py-3 px-4 bg-action text-on-primary font-label-lg text-label-lg rounded-xl shadow-md hover:bg-primary active:scale-95 transition-all flex items-center justify-center gap-2 font-bold"
          type="button"
          onClick={onApply}
        >
          <Icon name="filter_alt" className="text-[20px]" />
          {data.applyFilterLabel}
        </button>
        <button
          className="w-full py-2 px-4 bg-surface-container-low text-secondary font-label-md text-label-md rounded-xl hover:bg-surface-container hover:text-on-surface transition-all"
          type="button"
          onClick={onReset}
        >
          {" Xoá tất cả điều kiện "}
        </button>
      </div>
    </aside>
  );
}
