import { formatNumber } from "../../../utils/formatNumber";
import type { GuestExploreEditorialHeroSectionData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { Link } from "react-router";

export function GuestExploreEditorialHeroSection({
  data,
}: {
  data: GuestExploreEditorialHeroSectionData;
}) {
  return (
    <section className="relative w-full rounded-2xl bg-surface-container-low shadow-[0_4px_24px_rgba(241,120,153,0.08)] overflow-hidden mb-space-xl">
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-primary-container/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 right-1/4 w-80 h-80 bg-tertiary-fixed/30 rounded-full blur-3xl pointer-events-none"></div>
      <div className="relative max-w-7xl mx-auto px-margin py-space-xl grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-center">
        <div className="lg:col-span-7 flex flex-col gap-space-md">
          <div className="inline-flex items-center gap-2 px-space-md py-1 rounded-full bg-secondary-container text-on-secondary-container w-fit">
            <Icon name="verified" className="text-primary text-[16px]" />
            <span className="font-label-sm text-label-sm uppercase tracking-wider">
              {"Cộng đồng Mẹ & Bé văn minh số 1"}
            </span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface leading-tight tracking-tight font-display">
            {" Nuôi con thông thái, "}
            <br className="hidden sm:inline" />
            <span className="text-primary italic font-body-lg">
              {"tiết kiệm & sẻ chia"}
            </span>
            {" cùng " + formatNumber(data.memberCountLabel) + "+ Mẹ Bỉm "}
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-xl">
            {
              " Nền tảng thanh lý & trao đổi đồ dùng mẹ và bé có kiểm định an toàn và bảo chứng ký quỹ số 1 Việt Nam. Cho bé yêu khởi đầu trọn vẹn, trút bỏ gánh nặng chi tiêu. "
            }
          </p>
          <div className="flex flex-wrap items-center gap-space-md pt-space-xs">
            <Link
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-on-primary font-label-lg text-label-lg shadow-[0_6px_20px_rgba(199,68,107,0.28)] hover:bg-primary/95 hover:scale-[1.02] active:scale-[0.98] transition-all"
              to="/login"
            >
              <Icon name="explore" className="text-[20px]" />
              <span>{"Khám phá ngay (Không cần đăng nhập)"}</span>
            </Link>
            <button
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-surface-container-lowest text-on-surface font-label-lg text-label-lg shadow-xs hover:shadow-md transition-all hover:scale-[1.01]"
              type="button"
              data-demo-action="navigate"
              data-demo-id={"/login"}
            >
              <svg aria-hidden="true" className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                ></path>
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                ></path>
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  fill="#FBBC05"
                ></path>
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                ></path>
              </svg>
              <span>{"Đăng nhập nhanh với Google"}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm pt-space-md">
            <div className="flex items-center gap-space-xs p-space-xs rounded-lg bg-surface/80">
              <Icon name="sanitizer" className="text-primary text-[20px]" />
              <span className="font-label-md text-label-md text-on-surface">
                {"Tình trạng được mô tả"}
              </span>
            </div>
            <div className="flex items-center gap-space-xs p-space-xs rounded-lg bg-surface/80">
              <Icon name="fact_check" className="text-primary text-[20px]" />
              <span className="font-label-md text-label-md text-on-surface">
                {"Đồng kiểm tại nhà"}
              </span>
            </div>
            <div className="flex items-center gap-space-xs p-space-xs rounded-lg bg-surface/80">
              <Icon
                name="published_with_changes"
                className="text-primary text-[20px]"
              />
              <span className="font-label-md text-label-md text-on-surface">
                {"Tin đăng có kiểm duyệt"}
              </span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 relative flex justify-center">
          <div className="relative w-full max-w-md aspect-[4/5] rounded-3xl overflow-hidden shadow-[0_12px_36px_rgba(241,120,153,0.18)] bg-surface-container">
            <img
              className="w-full h-full object-cover"
              data-alt="A warm, candid photograph of an affectionate Vietnamese mother laughing and hugging her happy 8-month-old baby in a sunlit Scandinavian living room with soft blush accents, houseplants, light wood furniture, clean pastel aesthetics, high clarity, joyful authentic motherhood moment"
              src="/assets/images/4604650b11d370ba.jpg"
              alt="A warm, candid photograph of an affectionate Vietnamese mother laughing and hugging her happy 8-month-old baby in a sunlit Scandinavian living room with soft blush accents, houseplants, light wood furniture, clean pastel aesthetics, high clarity, joyful authentic motherhood moment"
            />
            <div className="absolute inset-0 bg-linear-to-t from-inverse-surface/40 via-transparent to-transparent"></div>
            <div className="absolute bottom-4 left-4 right-4 p-3 rounded-2xl bg-surface/90 backdrop-blur-md shadow-md flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-secondary-container flex items-center justify-center text-primary">
                  <Icon name="chevron_left" className="text-[20px]" />
                </span>
                <div>
                  <p className="font-label-md text-label-md text-on-surface font-semibold">
                    {"Bảo chứng MamiHub"}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {"Giữ tiền an toàn tới khi Mẹ hài lòng"}
                  </p>
                </div>
              </div>
              <span className="font-label-sm text-label-sm px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-bold">
                {"Cộng đồng mẹ & bé"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
