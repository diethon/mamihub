import { useDemo } from "../../context/DemoContext";
import {
  mockProductDetailPageData,
  mockProductDetailRightColumnData,
  mockProductDetailLeftColumnData,
  mockProductDetailBottomSectionData,
} from "../../data/mock/productDetailViews";
import { sellerProductsIds, relatedProductsIds } from "../../data/mock/feeds";
import {
  toSellerProductCard,
  toRelatedProductCard,
} from "../../lib/productViews";

import { getCardContext as getMockCardContext } from '../../lib/runtimeCardContext';
import { Icon } from "../../components/common/Icon";
import { Link, useParams } from "react-router";
import { ProductDetailLeftColumn } from "./sections/ProductDetailLeftColumn";
import { ProductDetailRightColumn } from "./sections/ProductDetailRightColumn";
import { ProductDetailBottomSection } from "./sections/ProductDetailBottomSection";
export function ProductDetailPage() {
  const { state, account, mode, categories } = useDemo();
  const cardContext = (id: string) =>
    getMockCardContext(id, state.products, state.users, account.favorites);
  const { id = "aprica-karoon" } = useParams();
  const product = state.products.find(
    (product) => product.id === id || product.slug === id,
  );
  if (!product || !["ACTIVE", "SOLD"].includes(product.status))
    return (
      <main className="pt-36 px-margin pb-16">
        <h1>Không tìm thấy sản phẩm</h1>
        <Link className="text-primary underline" to="/products">
          Quay lại khám phá
        </Link>
      </main>
    );
  const seller = state.users.find((user) => user.id === product.sellerId);
  const leftColumn = {
    ...mockProductDetailLeftColumnData,
    product,
    mainImageAlt: product.imageAlt,
    galleryCountLabel: product.images.length + ' ảnh',
  };
  const rightColumn = {
    ...mockProductDetailRightColumnData,
    product,
    conditionLabel: product.conditionDescription,
    location: product.location,
    sellerAvatar: seller?.avatar ?? "",
    sellerAvatarAlt: seller?.name ?? "Người bán",
    sellerName: seller?.name ?? "Người bán",
    sellerRating: String(seller?.rating ?? "—"),
    sellerChatLabel: `Nhắn ${seller?.name ?? "người bán"}`,
    sellerBio: mode === 'api' ? '' : mockProductDetailRightColumnData.sellerBio,
    sellerResponse: mode === 'api' ? '' : mockProductDetailRightColumnData.sellerResponse,
    brandDescription:
      product.description ?? "Đồ dùng mẹ và bé trong cộng đồng Mamihub.",
    discount:
      product.originalPrice > 0
        ? Math.max(
            0,
            Math.round((1 - product.price / product.originalPrice) * 100),
          )
        : 0,
  };
  const data = {
    ...mockProductDetailPageData,
    breadcrumbTitle: product.name,
    listingCodeLabel: product.id,
    categoryLabel: categories?.find(category => category.id === product.categoryId)?.name ?? 'Danh mục',
  };
  const sellerProducts = (mode === 'api' ? state.products.filter(item => item.id !== product.id && item.status === 'ACTIVE').map(item => item.id) : sellerProductsIds)
    .filter(
      (id) =>
        state.products.find((item) => item.id === id)?.sellerId ===
        product.sellerId,
    )
    .map((id) => toSellerProductCard(cardContext(id)));
  const relatedProducts = (mode === 'api' ? state.products.filter(item => item.id !== product.id && item.status === 'ACTIVE').map(item => item.id) : relatedProductsIds)
    .filter(
      (id) =>
        state.products.find((item) => item.id === id)?.categoryId ===
        product.categoryId,
    )
    .map((id) => toRelatedProductCard(cardContext(id)));
  return (
    <main className="w-full pt-28 bg-surface">
      <div className="flex flex-col w-full">
        <div className="relative w-full max-w-[1320px] mx-auto px-4 md:px-6 py-6 md:py-8">
          <div className="flex flex-wrap items-center justify-between gap-space-sm mb-space-md">
            <nav className="flex min-w-0 flex-wrap items-center gap-space-xs text-sm text-secondary">
              <Link className="hover:text-primary transition-colors" to="/">
                {"Trang chủ"}
              </Link>
              <Icon
                name="chevron_right"
                className="text-[16px] text-outline-variant"
              />
              <a
                className="hover:text-primary transition-colors"
                href="#"
                data-demo-action="navigate"
                data-demo-id={"/products"}
              >
                {data.categoryLabel}
              </a>
              <Icon
                name="chevron_right"
                className="text-[16px] text-outline-variant"
              />
              <span className="text-primary font-semibold">
                {data.breadcrumbTitle}
              </span>
            </nav>
            <div className="flex items-center gap-space-xs text-on-surface-variant font-label-sm text-label-sm">
              {mode !== 'api' && <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-container-high rounded-full text-secondary">
                <Icon name="visibility" className="text-[14px]" />
                {" " + String(data.viewerCountLabel) + " mẹ đang xem "}
              </span>}
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-container-low rounded-full text-outline">
                {data.listingCodeLabel}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
            <ProductDetailLeftColumn key={product.id} data={leftColumn} />
            <ProductDetailRightColumn data={rightColumn} />
          </div>
          <ProductDetailBottomSection
            sellerId={product.sellerId}
            data={{ ...mockProductDetailBottomSectionData, sellerListingCountLabel: sellerProducts.length, sellerListingsDescription: mode === 'api' ? 'Các tin đang hiển thị của người bán này' : mockProductDetailBottomSectionData.sellerListingsDescription }}
            sellerProducts={sellerProducts}
            relatedProducts={relatedProducts}
          />
        </div>
      </div>
    </main>
  );
}
