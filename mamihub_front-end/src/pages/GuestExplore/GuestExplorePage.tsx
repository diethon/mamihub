import { useDemo } from "../../context/DemoContext";
import {
  mockGuestExploreEditorialHeroSectionData,
  mockGuestExploreInteractivePersonalizationCardSecondsSurveyData,
  mockGuestExploreMarketplaceShowcaseData,
} from "../../data/mock/guestExploreViews";
import { guestProductsIds } from "../../data/mock/feeds";
import { toGuestProductCard } from "../../lib/productViews";
import { escrowPillars } from "../../data/mock/content";
import { marketplacePillars } from '../../data/marketplaceContent';
import { getCardContext as getMockCardContext } from '../../lib/runtimeCardContext';
import { Icon } from "../../components/common/Icon";
import { Link } from "react-router";
import { GuestExploreEditorialHeroSection } from "./sections/GuestExploreEditorialHeroSection";
import { GuestExploreInteractivePersonalizationCardSecondsSurvey } from "./sections/GuestExploreInteractivePersonalizationCardSecondsSurvey";
import { GuestExploreMarketplaceShowcase } from "./sections/GuestExploreMarketplaceShowcase";
import { GuestExploreExplanatorySection } from "./sections/GuestExploreExplanatorySection";
export function GuestExplorePage() {
  const { state, account, mode, catalog } = useDemo();
  const cardContext = (id: string) =>
    getMockCardContext(id, state.products, state.users, account.favorites);
  const guestProducts = (mode === 'api' ? catalog?.productIds ?? [] : guestProductsIds)
    .filter(
      (id) =>
        state.products.find((product) => product.id === id)?.status ===
        "ACTIVE",
    )
    .map((id) => toGuestProductCard(cardContext(id)));
  return (
    <main className="w-full grow pt-16 bg-background flex flex-col items-center justify-center py-space-xl px-margin-mobile md:px-margin">
      <div className="flex flex-col w-full">
        <aside
          aria-label="Thông báo khách"
          className="w-full bg-secondary-container/40 backdrop-blur-xs shadow-[0_2px_10px_rgba(241,120,153,0.06)] rounded-xl mb-space-lg"
        >
          <div className="max-w-7xl mx-auto px-space-md py-space-sm flex flex-col md:flex-row items-center justify-between gap-space-sm">
            <div className="flex items-center gap-space-sm">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary">
                <Icon name="favorite" className="text-[18px]" />
              </span>
              <p className="font-body-md text-body-md text-on-surface">
                <strong className="font-headline-md text-headline-md text-primary font-semibold">
                  {"Chào mừng Mẹ đến với Mamihub!"}
                </strong>
                <span className="text-on-surface-variant ml-1">
                  {
                    "Mẹ đang duyệt ở chế độ Khách — tự do xem & chọn món đồ ưng ý."
                  }
                </span>
              </p>
            </div>
            <div className="flex items-center gap-space-sm w-full md:w-auto justify-end">
              <Link
                className="inline-flex items-center gap-1.5 px-space-md py-1.5 rounded-full bg-action text-on-primary font-label-md text-label-md shadow-[0_2px_8px_rgba(241,120,153,0.2)] hover:bg-action/90 transition-all hover:scale-[1.02] active:scale-[0.98]"
                data-path="register"
                to="/register"
              >
                <Icon name="redeem" className="text-[16px]" />
                <span>{"Đăng ký nhận quà mẹ mới 50K"}</span>
              </Link>
              <Link
                className="inline-flex items-center px-space-md py-1.5 rounded-full bg-surface-container-lowest text-primary font-label-md text-label-md shadow-xs hover:bg-surface-container-low transition-colors"
                data-path="login"
                to="/login"
              >
                {" Đăng nhập "}
              </Link>
            </div>
          </div>
        </aside>
        <GuestExploreEditorialHeroSection
          data={mockGuestExploreEditorialHeroSectionData}
        />
        <GuestExploreInteractivePersonalizationCardSecondsSurvey
          data={mockGuestExploreInteractivePersonalizationCardSecondsSurveyData}
        />
        <GuestExploreMarketplaceShowcase
          data={mockGuestExploreMarketplaceShowcaseData}
          guestProducts={guestProducts}
        />
          <GuestExploreExplanatorySection escrowPillars={mode === 'api' ? marketplacePillars : escrowPillars} />
        <div className="w-full bg-linear-to-r from-primary to-primary-container text-on-primary rounded-2xl p-space-md flex flex-col md:flex-row items-center justify-between gap-space-md shadow-[0_8px_30px_rgba(199,68,107,0.25)]">
          <div className="flex items-center gap-space-sm text-center md:text-left">
            <span className="hidden sm:flex w-10 h-10 rounded-full bg-white/20 items-center justify-center shrink-0">
              <Icon name="card_giftcard" className="text-[24px]" />
            </span>
            <div>
              <p className="font-headline-md text-headline-md font-bold">
                {"Tạo tài khoản miễn phí chỉ trong 30 giây"}
              </p>
              <p className="font-body-sm text-body-sm opacity-90">
                {
                  "Nhận ngay voucher 50.000₫ cho đơn đầu tiên + Tặng cẩm nang nuôi dạy con theo Easy"
                }
              </p>
            </div>
          </div>
          <div className="flex items-center gap-space-sm w-full md:w-auto justify-center">
            <Link
              className="px-space-lg py-2.5 rounded-xl bg-surface-container-lowest text-primary font-label-md text-label-md shadow-md hover:scale-105 transition-all text-center"
              data-path="register"
              to="/register"
            >
              {" Đăng ký & Nhận 50K ngay "}
            </Link>
            <Link
              className="px-space-md py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-on-primary font-label-md text-label-md transition-colors text-center"
              data-path="login"
              to="/login"
            >
              {" Tôi đã có tài khoản "}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
