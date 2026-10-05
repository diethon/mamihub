import { requireCartItem } from "./selectors";
import type {
  CartPageData,
  CartLeftColumnData,
  CartRightColumnData,
  CartCrossSellRecommendationSectionData,
} from "../../types/screens";
import { requireProduct, requireUser } from "./selectors";
import { mockCartTotals } from "./cart";

export const mockCartPageData: CartPageData = {
  cartDescription: "Giỏ hàng của mẹ (3 sản phẩm từ 2 người bán)",
  combinedShippingLocation: " từ các mẹ cùng khu vực Cầu Giấy & Hà Đông! ",
  shippingSavings: 60000,
  readyItems: " 3 món sẵn sàng ",
};

export const mockCartLeftColumnData: CartLeftColumnData = {
  thuHang: requireUser("user-thu-hang"),
  stroller: requireProduct("product-aprica-karoon"),
  bodySuit: requireProduct("product-nous-cart"),
  warmer: requireProduct("product-mamalove-cart"),
  selectionCount: 3,
  thuHangRating: " ★ 5.0 ",
  thuHangReviewCount: 24,
  thuHangLocation: " Hà Đông, Hà Nội (Cách 3.2km) ",
  sellerDiscountAmount1: 30000,
  sellerDiscountAmount2: 1000000,
  thuHangChatLabel: " Chat với mẹ Hằng ",
  strollerImageAlt: "Xe đẩy Aprica Karoon Air",
  strollerDiscount: 62,
  strollerTitle:
    " Xe đẩy du lịch gấp gọn Aprica Karoon Air siêu nhẹ 3.9kg bản hồng pastel ",
  strollerCondition: " Độ mới: Như mới (95%) ",
  strollerSanitization: " Đã tiệt trùng UV ",
  strollerOriginalPrice: 3800000,
  strollerStock: " Đồ mẹ thanh lý: Chỉ có 1 món duy nhất ",
  strollerItem: requireCartItem("product-aprica-karoon"),
  maiAnhAvatarAlt: "Nguyễn Mai Anh portrait",
  maiAnhAvatar: "/assets/images/9d2f6acaa03ca3e3.jpg",
  maiAnhName: "Nguyễn Mai Anh (Bé Bon)",
  maiAnhRating: " Mẹ Uy Tín 4.9★ ",
  maiAnhLocation: " Cầu Giấy, Hà Nội (Cách 1.8km) ",
  maiAnhResponse: "Phản hồi trong 5 phút",
  maiAnhChatLabel: " Chat với mẹ Mai Anh ",
  bodySuitImageAlt: "Combo Set Body Suit Nous",
  bodySuitDiscount: 45,
  bodySuitCondition: " Độ mới: Như mới 99% ",
  bodySuitVariant: " Size: 3-6m · Màu be pastel ",
  bodySuitItem: requireCartItem("product-nous-cart"),
  warmerImageAlt: "Máy hâm sữa Mamalove",
  warmerDiscount: 53,
  warmerWarranty: " Còn bảo hành 8 tháng ",
  warmerAccessories: " Kèm khay xốp zin & nguồn ",
  warmerItem: requireCartItem("product-mamalove-cart"),
};

export const mockCartRightColumnData: CartRightColumnData = {
  totals: mockCartTotals,
  parcelCount: 2,
  subtotalLabel: "Tạm tính (3 món)",
  checkoutLabel: "Tiến hành đặt hàng (3 món)",
};

export const mockCartCrossSellRecommendationSectionData: CartCrossSellRecommendationSectionData =
  {
    nearbyAreaDescription:
      "Đồ dùng cho bé cùng khu vực Cầu Giấy - Hà Đông, ghép đơn để tiết kiệm phí vận chuyển",
  };
