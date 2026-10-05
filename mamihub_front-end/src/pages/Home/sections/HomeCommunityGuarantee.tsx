import { Icon } from "../../../components/common/Icon";
import { Link } from "react-router";
export function HomeCommunityGuarantee() {
  return (
    <section aria-labelledby="community-safety-heading" className="max-w-[1200px] mx-auto px-4 md:px-margin py-space-md">
      <div className="bg-linear-to-r from-secondary-container via-surface-container-low to-tertiary-fixed/40 rounded-3xl p-6 md:p-10 shadow-xs relative overflow-hidden">
        <div className="max-w-3xl mb-8">
          <div className="inline-flex max-w-full items-center gap-1.5 px-3 py-1 bg-surface-container-lowest/80 text-primary rounded-full text-[13px] font-medium leading-5">
            <Icon
              name="verified_user"
              className="shrink-0 text-[16px] text-primary-container"
            />
            <span>{"Mua bán an tâm hơn"}</span>
          </div>
          <h2 id="community-safety-heading" className="mt-3 text-headline-lg text-on-surface font-bold font-display">
            {"An tâm hơn khi mua bán trên Mamihub"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-secondary">
            {
              "Tin đăng được kiểm duyệt trước khi công khai, đồng thời cộng đồng có thể báo cáo những nội dung không phù hợp."
            }
          </p>
          <Link to="/help#reports" className="mt-2 inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold leading-6 text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action">
            Xem quy tắc cộng đồng<Icon name="arrow_forward" className="text-[16px]" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-surface-container-lowest/90 p-5 rounded-2xl border border-white/70 flex items-start gap-3 md:flex-col lg:flex-row">
            <div className="w-12 h-12 rounded-2xl bg-primary-fixed text-primary-container flex items-center justify-center shrink-0">
              <Icon name="fact_check" className="text-[24px]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-label-lg text-label-lg text-on-surface font-semibold mb-1">
                {"Thông tin minh bạch"}
              </h3>
              <p className="text-sm leading-6 text-secondary">
                {
                  "Xem mô tả, tình trạng sản phẩm và thông tin người bán trước khi quyết định."
                }
              </p>
            </div>
          </div>
          <div className="bg-surface-container-lowest/90 p-5 rounded-2xl border border-white/70 flex items-start gap-3 md:flex-col lg:flex-row">
            <div className="w-12 h-12 rounded-2xl bg-primary-fixed text-primary-container flex items-center justify-center shrink-0">
              <Icon name="verified" className="text-[24px]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-label-lg text-label-lg text-on-surface font-semibold mb-1">
                {"Tin đăng được kiểm duyệt"}
              </h3>
              <p className="text-sm leading-6 text-secondary">
                {
                  "Mamihub xem xét tin đăng trước khi hiển thị công khai trên cộng đồng."
                }
              </p>
            </div>
          </div>
          <div className="bg-surface-container-lowest/90 p-5 rounded-2xl border border-white/70 flex items-start gap-3 md:flex-col lg:flex-row">
            <div className="w-12 h-12 rounded-2xl bg-primary-fixed text-primary-container flex items-center justify-center shrink-0">
              <Icon name="flag" className="text-[24px]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-label-lg text-label-lg text-on-surface font-semibold mb-1">
                {"Báo cáo dễ dàng"}
              </h3>
              <p className="text-sm leading-6 text-secondary">
                {
                  "Phát hiện nội dung bất thường? Gửi báo cáo để Mamihub kiểm tra và xử lý."
                }
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
