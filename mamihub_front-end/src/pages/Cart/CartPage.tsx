import { useDemo } from "../../context/DemoContext";
import { resolveCartItems } from "../../lib/cartViews";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  mockCartPageData,
  mockCartRightColumnData,
  mockCartCrossSellRecommendationSectionData,
} from "../../data/mock/cartViews";
import { cartRecommendationsIds } from "../../data/mock/feeds";
import { toRecommendedProductCard } from "../../lib/productViews";
import { getCardContext as getMockCardContext } from '../../lib/runtimeCardContext';
import { Icon } from "../../components/common/Icon";
import { Link } from "react-router";
import { CartLeftColumn } from "./sections/CartLeftColumn";
import { CartRightColumn } from "./sections/CartRightColumn";
import { CartCrossSellRecommendationSection } from "./sections/CartCrossSellRecommendationSection";
export function CartPage() {
  const { state, account, mode, catalog } = useDemo();
  const cardContext = (id: string) =>
    getMockCardContext(id, state.products, state.users, account.favorites);
  const { totals } = useDemo();
  const items = resolveCartItems(account.cart, state.products, state.users);
  const rightColumn = {
    ...mockCartRightColumnData,
    totals,
    parcelCount: new Set(
      items
        .filter((item) => account.selected.includes(item.product.id))
        .map((item) => item.seller.id),
    ).size,
    subtotalLabel: `Tạm tính (${account.selected.length} sản phẩm)`,
    checkoutLabel: `Thanh toán (${account.selected.length} sản phẩm)`,
  };
  const data = { ...mockCartPageData, readyItems: account.cart.length, cartDescription: `Giỏ hàng (${items.length} sản phẩm từ ${new Set(items.map(item => item.seller.id)).size} người bán)` };
  const cartRecommendations = (mode === 'api' ? catalog?.productIds ?? [] : cartRecommendationsIds)
    .filter(
      (id) =>
        state.products.find((product) => product.id === id)?.status ===
        "ACTIVE",
    )
    .map((id) => toRecommendedProductCard(cardContext(id)));
  return (
    <main className="w-full pt-28 bg-surface">
      <div className="flex flex-col w-full">
        <div className="max-w-[1320px] w-full mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
          <div className="flex flex-col gap-space-xs">
            <nav className="flex items-center gap-2 font-label-sm text-label-sm text-secondary">
              <Link
                className="hover:text-primary transition-colors flex items-center gap-1"
                to="/"
              >
                <Icon name="home" className="text-[16px]" />
                {" Trang chủ "}
              </Link>
              <span>{"/"}</span>
              <span className="text-on-surface font-semibold">
                {data.cartDescription}
              </span>
            </nav>
            <div className="bg-secondary-container/50 rounded-xl px-4 py-2.5 flex items-center justify-between text-on-surface">
              <div className="flex items-center gap-2.5">
                <Icon name="local_shipping" className="text-primary" />
                <p className="font-body-sm text-body-sm text-on-surface">
                  <span className="font-bold text-primary">
                    {mode === 'api' ? 'Phí vận chuyển được tính lại bởi hệ thống' : 'Mẹ đang được hỗ trợ Freeship kết hợp'}
                  </span>
                  {mode === 'api' ? ' theo các món đã chọn.' : data.combinedShippingLocation}
                </p>
              </div>
              <div hidden={!totals.shippingDiscount} className="hidden md:flex items-center gap-1.5 font-label-sm text-label-sm text-primary font-semibold">
                <Icon name="verified" className="text-[18px]" />
                {" Tiết kiệm " +
                  formatCurrency(mode === 'api' ? totals.shippingDiscount : data.shippingSavings, " đ") +
                  " "}
              </div>
            </div>
          </div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm pb-1">
            <div>
              <h1 className="font-display text-3xl md:text-4xl text-on-surface font-bold flex items-center gap-3">
                {" Giỏ hàng của mẹ "}
                <span className="font-label-md text-label-md px-3 py-1 bg-secondary-fixed text-primary rounded-full font-bold">
                  {data.readyItems}
                </span>
              </h1>
              <p className="font-body-md text-body-md text-secondary mt-0.5">
                {
                  " Chọn những món đồ bạn muốn đặt mua. "
                }
              </p>
            </div>
            <div className="inline-flex items-center gap-2.5 bg-surface-container-low px-4 py-2.5 rounded-full shadow-xs">
              <Icon
                name="shield_with_heart"
                className="text-primary text-[22px]"
              />
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-primary font-bold">
                  {"Đơn hàng qua Mamihub"}
                </span>
                <span className="font-body-sm text-body-sm text-secondary">
                  {"Giá và tồn kho được kiểm tra khi đặt đơn"}
                </span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
            <CartLeftColumn items={items} />
            <CartRightColumn data={rightColumn} />
          </div>
          <CartCrossSellRecommendationSection
            data={{ ...mockCartCrossSellRecommendationSectionData, nearbyAreaDescription: 'Những món đồ đang hiển thị trên Mamihub.' }}
            cartRecommendations={cartRecommendations}
          />
        </div>
      </div>
    </main>
  );
}
