import { Icon } from "../../../components/common/Icon";
export function HomeCommunityGuarantee() {
  return (
    <section className="max-w-[1200px] mx-auto px-margin py-space-md">
      <div className="bg-linear-to-r from-secondary-container via-surface-container-low to-tertiary-fixed/40 rounded-3xl p-6 md:p-10 shadow-xs relative overflow-hidden">
        <div className="max-w-xl stitch-space-y-3 mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container-lowest/80 text-primary rounded-full text-label-sm font-label-sm">
            <Icon
              name="shield_with_heart"
              className="text-[16px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            />
            <span>{"Cộng đồng có kiểm duyệt"}</span>
          </div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold font-display">
            {" An tâm mua bán giữa các mẹ bỉm sữa "}
          </h2>
          <p className="font-body-md text-body-md text-secondary">
            {
              " Mọi bài đăng trên Mamihub đều tuân thủ nghiêm ngặt quy chế kiểm duyệt, giúp cộng đồng theo dõi và báo cáo nội dung không phù hợp. "
            }
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-surface-container-lowest/90 backdrop-blur-xs p-5 rounded-2xl shadow-xs flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
              <Icon name="fact_check" className="text-[24px]" />
            </div>
            <div>
              <h3 className="font-label-lg text-label-lg text-on-surface font-semibold mb-1">
                {"Thông tin rõ ràng"}
              </h3>
              <p className="font-body-sm text-body-sm text-secondary">
                {
                  "Xem mô tả, tình trạng sản phẩm và thỏa thuận kiểm tra với người bán trước khi đặt hàng."
                }
              </p>
            </div>
          </div>
          <div className="bg-surface-container-lowest/90 backdrop-blur-xs p-5 rounded-2xl shadow-xs flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
              <Icon name="badge" className="text-[24px]" />
            </div>
            <div>
              <h3 className="font-label-lg text-label-lg text-on-surface font-semibold mb-1">
                {"Tin đăng được duyệt"}
              </h3>
              <p className="font-body-sm text-body-sm text-secondary">
                {
                  "Admin xét duyệt tin đăng trước khi sản phẩm xuất hiện trong danh mục công khai."
                }
              </p>
            </div>
          </div>
          <div className="bg-surface-container-lowest/90 backdrop-blur-xs p-5 rounded-2xl shadow-xs flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-tertiary-fixed text-tertiary flex items-center justify-center shrink-0">
              <Icon name="currency_exchange" className="text-[24px]" />
            </div>
            <div>
              <h3 className="font-label-lg text-label-lg text-on-surface font-semibold mb-1">
                {"Báo cáo nội dung"}
              </h3>
              <p className="font-body-sm text-body-sm text-secondary">
                {
                  "Gửi báo cáo tin đăng hoặc tài khoản để admin xem xét và xử lý."
                }
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
