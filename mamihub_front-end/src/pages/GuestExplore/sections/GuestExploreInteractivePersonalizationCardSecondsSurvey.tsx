import { useDemo } from "../../../context/DemoContext";
import { useNavigate } from "react-router";
import { formatNumber } from "../../../utils/formatNumber";
import type { GuestExploreInteractivePersonalizationCardSecondsSurveyData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
export function GuestExploreInteractivePersonalizationCardSecondsSurvey({
  data,
}: {
  data: GuestExploreInteractivePersonalizationCardSecondsSurveyData;
}) {
  const { state, preference } = useDemo();
  const navigate = useNavigate();
  const age = state.preferences["survey-age"] ?? "INFANT";
  const location = state.preferences["survey-location"] ?? "Hà Nội";
  return (
    <section
      className="w-full bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(241,120,153,0.08)] mb-space-xl"
      id="quick-filter"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-xs pb-space-md border-b-0">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-on-primary text-label-sm font-bold">
              {"10s"}
            </span>
            <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold tracking-tight font-display">
              {"Cá nhân hoá góc mua sắm của Mẹ"}
            </h2>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            {
              "Chọn nhanh độ tuổi và khu vực để hệ thống gợi ý đồ dùng chuẩn xác nhất, gần nhà nhất."
            }
          </p>
        </div>
        <span className="font-label-sm text-label-sm text-secondary bg-surface-container px-3 py-1 rounded-full self-start md:self-auto">
          {"Tự động lưu tạm thời"}
        </span>
      </div>
      <form
        className="mt-space-md flex flex-col gap-space-lg"
        onSubmit={(event) => {
          event.preventDefault();
          const category =
            age === "MOTHER"
              ? "do-dung-me"
              : age === "NEWBORN"
                ? "do-so-sinh"
                : age === "TODDLER"
                  ? "do-choi"
                  : "quan-ao-be";
          navigate(
            "/products?category=" +
              category +
              "&location=" +
              encodeURIComponent(location),
          );
        }}
      >
        <div className="flex flex-col gap-space-xs">
          <label className="font-label-md text-label-md text-on-surface font-semibold flex items-center gap-1.5">
            <Icon name="child_care" className="text-primary text-[18px]" />
            <span>{"1. Mẹ đang quan tâm đồ dùng cho bé ở độ tuổi nào?"}</span>
          </label>
          <div
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-space-xs pt-1"
            id="age-options"
          >
            <button
              className="age-btn px-space-md py-2.5 rounded-full bg-surface-container text-on-surface font-label-md text-label-md hover:bg-secondary-container/60 transition-all text-center flex items-center justify-center gap-1"
              type="button"
              aria-pressed={age === "NEWBORN"}
              onClick={() => preference("survey-age", "NEWBORN")}
            >
              <span>{data.newbornOption}</span>
            </button>
            <button
              className="age-btn px-space-md py-2.5 rounded-full bg-secondary-container text-primary font-label-md text-label-md shadow-xs transition-all text-center flex items-center justify-center gap-1 active-choice"
              type="button"
              aria-pressed={age === "INFANT"}
              onClick={() => preference("survey-age", "INFANT")}
            >
              <Icon name="check" className="text-[16px]" />
              <span>{data.infantOption}</span>
            </button>
            <button
              className="age-btn px-space-md py-2.5 rounded-full bg-surface-container text-on-surface font-label-md text-label-md hover:bg-secondary-container/60 transition-all text-center flex items-center justify-center gap-1"
              type="button"
              aria-pressed={age === "OLDER"}
              onClick={() => preference("survey-age", "OLDER")}
            >
              <span>{data.olderInfantOption}</span>
            </button>
            <button
              className="age-btn px-space-md py-2.5 rounded-full bg-surface-container text-on-surface font-label-md text-label-md hover:bg-secondary-container/60 transition-all text-center flex items-center justify-center gap-1"
              type="button"
              aria-pressed={age === "TODDLER"}
              onClick={() => preference("survey-age", "TODDLER")}
            >
              <span>{data.toddlerOption}</span>
            </button>
            <button
              className="age-btn px-space-md py-2.5 rounded-full bg-surface-container text-on-surface font-label-md text-label-md hover:bg-secondary-container/60 transition-all text-center flex items-center justify-center gap-1 col-span-2 sm:col-span-1"
              type="button"
              aria-pressed={age === "MOTHER"}
              onClick={() => preference("survey-age", "MOTHER")}
            >
              <span>{data.motherOption}</span>
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-space-xs">
          <label className="font-label-md text-label-md text-on-surface font-semibold flex items-center gap-1.5">
            <Icon name="near_me" className="text-primary text-[18px]" />
            <span>
              {
                "2. Khu vực Mẹ sinh sống (để tìm người bán gần nhà & giao hoả tốc 2h)?"
              }
            </span>
          </label>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-space-xs pt-1"
            id="location-options"
          >
            <button
              className="loc-btn px-space-md py-2.5 rounded-full bg-secondary-container text-primary font-label-md text-label-md shadow-xs transition-all text-center flex items-center justify-center gap-1 active-loc"
              type="button"
              aria-pressed={location === "Hà Nội"}
              onClick={() => preference("survey-location", "Hà Nội")}
            >
              <Icon name="check" className="text-[16px]" />
              <span>{data.hanoiOption}</span>
            </button>
            <button
              className="loc-btn px-space-md py-2.5 rounded-full bg-surface-container text-on-surface font-label-md text-label-md hover:bg-secondary-container/60 transition-all text-center flex items-center justify-center gap-1"
              type="button"
              aria-pressed={location === "Hồ Chí Minh"}
              onClick={() => preference("survey-location", "Hồ Chí Minh")}
            >
              <span>{data.hcmOption}</span>
            </button>
            <button
              className="loc-btn px-space-md py-2.5 rounded-full bg-surface-container text-on-surface font-label-md text-label-md hover:bg-secondary-container/60 transition-all text-center flex items-center justify-center gap-1"
              type="button"
              aria-pressed={location === "Đà Nẵng"}
              onClick={() => preference("survey-location", "Đà Nẵng")}
            >
              <span>{data.danangOption}</span>
            </button>
            <button
              className="loc-btn px-space-md py-2.5 rounded-full bg-surface-container text-on-surface font-label-md text-label-md hover:bg-secondary-container/60 transition-all text-center flex items-center justify-center gap-1"
              type="button"
              aria-pressed={location === ""}
              onClick={() => preference("survey-location", "")}
            >
              <span>{data.otherLocationOption}</span>
            </button>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-space-md pt-space-xs bg-surface-container-low p-space-md rounded-xl">
          <div className="flex items-center gap-space-sm">
            <Icon name="tune" className="text-primary text-[24px]" />
            <span className="font-body-md text-body-md text-on-surface">
              {"Đã tìm thấy "}
              <strong className="text-primary font-semibold" id="item-count">
                {"" + formatNumber(data.matchingCountLabel) + " món đồ"}
              </strong>
              {" phù hợp gần Mẹ"}
            </span>
          </div>
          <button
            className="w-full sm:w-auto px-space-xl py-3 rounded-xl bg-primary text-on-primary font-label-lg text-label-lg shadow-[0_4px_16px_rgba(199,68,107,0.22)] hover:bg-primary/95 transition-all hover:scale-[1.02] active:scale-[0.98]"
            type="submit"
          >
            {" Lọc Đồ Mẹ & Bé Dành Riêng Cho Mẹ "}
          </button>
        </div>
      </form>
    </section>
  );
}
