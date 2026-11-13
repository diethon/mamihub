import type { HomeFlashDealsData } from "../../../types/screens";
import type { SearchProductCardData } from "../../../types/cards";
import { Icon } from "../../../components/common/Icon";
import { ExploreProductCard } from "../../../components/product/ExploreProductCard";
import { useDemo } from '../../../context/DemoContext';
export function HomeFlashDeals({
  data,
  flashDeals,
}: {
  data: HomeFlashDealsData;
  flashDeals: SearchProductCardData[];
}) {
  const { mode } = useDemo();
  return (
    <section className="max-w-[1200px] mx-auto px-margin py-space-lg">
      <div className="bg-surface-container-low rounded-3xl p-4 md:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center">
              <Icon name="bolt" className="text-[22px]" />
            </div>
            <div>
              <h2 className="font-headline-lg text-headline-lg text-primary font-bold font-display">
                {mode === 'api' ? 'Tin mới được duyệt' : 'Giá tốt hôm nay'}
              </h2>
              <p className="font-body-sm text-body-sm text-secondary">
                {mode === 'api' ? 'Sản phẩm mới từ cộng đồng mẹ và bé' : 'Ưu đãi độc quyền từ các mẹ bỉm muốn chuyển nhượng nhanh'}
              </p>
            </div>
          </div>
          {mode !== 'api' && <div className="inline-flex items-center gap-2 px-4 py-2 bg-surface-container-lowest rounded-full shadow-xs text-on-surface font-label-md text-label-md">
            <Icon name="schedule" className="text-[18px] text-primary" />
            <span className="text-secondary">{"Kết thúc sau:"}</span>
            <div className="flex items-center gap-1 font-bold text-primary">
              <span className="px-2 py-0.5 bg-secondary-container rounded-md">
                {String(data.countdownHours).padStart(2, "0")}
              </span>
              {" : "}
              <span className="px-2 py-0.5 bg-secondary-container rounded-md">
                {String(data.countdownMinutes)}
              </span>
              {" : "}
              <span className="px-2 py-0.5 bg-secondary-container rounded-md">
                {String(data.countdownSeconds)}
              </span>
            </div>
          </div>}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          {!flashDeals.length && <p role="status" className="col-span-full text-center text-secondary">Chưa có tin được duyệt.</p>}
          {flashDeals.map((data) => (
            <ExploreProductCard key={data.id} data={data} />
          ))}
        </div>
      </div>
    </section>
  );
}
