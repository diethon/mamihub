import type { TrustCardData } from "../../../types/content";
import { Icon } from "../../../components/common/Icon";
import { TrustCard } from "../../../components/common/TrustCard";
export function GuestExploreExplanatorySection({
  escrowPillars,
}: {
  escrowPillars: TrustCardData[];
}) {
  return (
    <section className="w-full bg-surface-container rounded-3xl p-space-xl shadow-[0_6px_24px_rgba(241,120,153,0.06)] relative overflow-hidden mb-space-lg">
      <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center gap-space-xs mb-space-xl">
        <span className="px-space-md py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm font-bold uppercase tracking-wider">
          {" Cộng đồng có kiểm duyệt "}
        </span>
        <h2 className="font-headline-xl text-headline-xl text-on-surface font-bold font-display">
          {" MamiHub — Mua bán và trao đổi cùng cộng đồng "}
        </h2>
        <p className="font-body-lg text-body-lg text-on-surface-variant">
          {
            " Xem mô tả, tình trạng sản phẩm và thông tin người bán trước khi đặt hàng. Tin đăng được admin xét duyệt; mẹ có thể báo cáo nội dung không phù hợp. "
          }
        </p>
      </div>
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-space-lg max-w-6xl mx-auto">
        {escrowPillars.map((data) => (
          <TrustCard key={data.id} data={data} />
        ))}
      </div>
      <div className="relative z-10 max-w-4xl mx-auto mt-space-xl p-space-md rounded-2xl bg-surface/80 backdrop-blur-xs flex flex-col sm:flex-row items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-sm text-left">
          <Icon name="support_agent" className="text-primary text-[32px]" />
          <div>
            <h4 className="font-label-lg text-label-lg text-on-surface font-semibold">
              {"Mẹ cần giải đáp thêm về quyền lợi khách mua?"}
            </h4>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {
                "Báo cáo tin đăng hoặc tài khoản để admin xem xét."
              }
            </p>
          </div>
        </div>
        <a
          className="px-space-md py-2 rounded-xl bg-surface-container-lowest text-primary font-label-md text-label-md shadow-xs hover:bg-surface transition-all whitespace-nowrap"
          href="#"
          data-demo-action="info"
        >
          {" Chat cùng Ban Cố Vấn "}
        </a>
      </div>
    </section>
  );
}
