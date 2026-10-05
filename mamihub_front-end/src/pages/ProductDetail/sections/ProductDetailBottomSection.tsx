import type { ProductDetailBottomSectionData } from "../../../types/screens";
import type {
  SellerProductCardData,
  RelatedProductCardData,
} from "../../../types/cards";

import { Icon } from "../../../components/common/Icon";
import { Link } from "react-router";
import { SellerProductCard } from "../../../components/product/SellerProductCard";
import { RelatedProductCard } from "../../../components/product/RelatedProductCard";
import { useDemo } from '../../../context/DemoContext';
export function ProductDetailBottomSection({
  data,
  sellerId,
  sellerProducts,
  relatedProducts,
}: {
  data: ProductDetailBottomSectionData;
  sellerId: string;
  sellerProducts: SellerProductCardData[];
  relatedProducts: RelatedProductCardData[];
}) {
  const { mode } = useDemo();
  return (
    <div className="mt-space-xl pt-space-lg flex flex-col gap-space-lg">
      <div className="flex flex-col gap-space-md">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-headline-lg text-headline-lg text-on-surface font-bold">
              {data.sellerListingsTitle}
            </h3>
            <p className="font-body-sm text-body-sm text-secondary">
              {data.sellerListingsDescription}
            </p>
          </div>
          <Link
            className="font-label-md text-label-md text-primary hover:underline flex items-center gap-0.5 font-semibold"
            to={`/profile?seller=${sellerId}`}
          >
            {mode === 'api' ? 'Xem hồ sơ người bán' : 'Xem tất cả ' + String(data.sellerListingCountLabel) + ' món'}
            <Icon name="arrow_forward" className="text-[16px]" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-space-md">
          {sellerProducts.map((data) => (
            <SellerProductCard key={data.id} data={data} />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-space-md mb-space-xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-headline-lg text-headline-lg text-on-surface font-bold">
              {mode === 'api' ? 'Sản phẩm cùng danh mục' : 'Xe đẩy cùng phân khúc mẹ có thể thích'}
            </h3>
            <p className="font-body-sm text-body-sm text-secondary">
              {mode === 'api' ? 'Khám phá những món đang được chia sẻ trong cộng đồng' : 'Được tuyển chọn theo độ uy tín và chứng nhận kiểm định an toàn'}
            </p>
          </div>
          <Link
            className="font-label-md text-label-md text-primary hover:underline flex items-center gap-0.5 font-semibold"
            to="/products"
          >
            {mode === 'api' ? 'Khám phá thêm' : 'Khám phá thêm xe đẩy'}
            <Icon name="arrow_forward" className="text-[16px]" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-space-md">
          {relatedProducts.map((data) => (
            <RelatedProductCard key={data.id} data={data} />
          ))}
        </div>
      </div>
    </div>
  );
}
