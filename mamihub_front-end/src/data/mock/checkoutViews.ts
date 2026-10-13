import { requireCartItem } from "./selectors";
import { requireAddress, requireProduct, requireUser } from "./selectors";
import type {
  CheckoutAShippingAddressSectionData,
  CheckoutBPackagesByMotherSplitData,
  CheckoutSummaryData,
  CheckoutCPaymentMethodsData,
  CheckoutPageData,
} from "../../types/screens";

import { mockCheckoutTotals } from "./cart";

export const mockCheckoutAShippingAddressSectionData: CheckoutAShippingAddressSectionData =
  {
    address: requireAddress("address-thu-ha-home"),

    addressLabel: " Địa chỉ nhà riêng (Có trẻ nhỏ) ",

    quietHoursLabel: " Bảo vệ cữ ngủ của bé (12h - 14h) ",
    deliveryInstructions:
      " Shipper gọi trước 15 phút, không bấm chuông cửa to, nhẹ tay giao tận phòng. ",
  };

export const mockCheckoutBPackagesByMotherSplitData: CheckoutBPackagesByMotherSplitData =
  {
    thuHang: requireUser("user-thu-hang"),
    stroller: requireProduct("product-aprica-karoon"),
    bodySuit: requireProduct("product-nous-cart"),
    warmer: requireProduct("product-mamalove-cart"),
    parcelCountLabel: 2,
    thuHangAvatarDescription:
      "Warm portrait avatar of an authentic Asian mother smiling warmly holding baby rattle natural sunlight soft pastel aesthetic",
    thuHangAvatar: "/assets/images/8e09d426acc4c06d.jpg",
    thuHangAvatarAlt:
      "Warm portrait avatar of an authentic Asian mother smiling warmly holding baby rattle natural sunlight soft pastel aesthetic",
    thuHangRating: " Mẹ Uy Tín 5.0★ ",
    thuHangLocation: " Hà Đông, Hà Nội • Cách 3.2km ",
    strollerImageDescription:
      "Lightweight Aprica Karoon Air baby stroller in pristine soft pastel pink and grey condition studio shot clean modern nursery setting",
    strollerImage: "/assets/images/11653772aefc5fc9.jpg",
    strollerImageAlt:
      "Lightweight Aprica Karoon Air baby stroller in pristine soft pastel pink and grey condition studio shot clean modern nursery setting",
    strollerTitle: " Xe đẩy du lịch Aprica Karoon Air 3.9kg Pastel ",
    strollerCondition: " Độ mới 95% ",
    strollerSanitization: " Đã khử trùng UV ",
    strollerAccessories: "Khung nguyên bản, đệm êm, tặng kèm lót điều hòa",
    strollerItem: requireCartItem("product-aprica-karoon"),
    expressService: "Mamihub Express (Hỏa tốc hẹn giờ)",
    expressEstimateAt: "2026-10-03T09:00:00+07:00",
    expressEstimateEndAt: "2026-10-03T11:00:00+07:00",
    expressFee: 35000,
    maiAnhAvatarDescription:
      "Smiling Vietnamese mother with cheerful expressions holding baby clothes soft tender lighting lifestyle portrait",
    maiAnhAvatar: "/assets/images/cc59e519e53af7de.jpg",
    maiAnhAvatarAlt:
      "Smiling Vietnamese mother with cheerful expressions holding baby clothes soft tender lighting lifestyle portrait",
    maiAnhName: "Mẹ Nguyễn Mai Anh (Bé Bon)",
    maiAnhRating: " Mẹ Uy Tín 4.9★ ",
    maiAnhLocation: " Cầu Giấy, Hà Nội • Cách 1.8km ",
    bodySuitImageDescription:
      "Set of baby organic cotton bodysuits Nous brand gentle muted pastel colors with cute teddy bear bib laid on woven wooden tray",
    bodySuitImage: "/assets/images/9f5b11043d5d3340.jpg",
    bodySuitImageAlt:
      "Set of baby organic cotton bodysuits Nous brand gentle muted pastel colors with cute teddy bear bib laid on woven wooden tray",
    bodySuitTitle: " Combo Set Body Suit Nous Cotton Kèm Yếm Gấu ",
    bodySuitCondition: " Mới 99% (Chưa qua giặt tẩy) ",
    bodySuitSize: "Size: 3 - 6 tháng",
    bodySuitItem: requireCartItem("product-nous-cart"),
    warmerImageDescription:
      "Mamalove electric baby bottle warmer and steam sterilizer with digital LED display 37 celsius aesthetic pastel kitchen setup",
    warmerImage: "/assets/images/5ee9eca8b47402e4.jpg",
    warmerImageAlt:
      "Mamalove electric baby bottle warmer and steam sterilizer with digital LED display 37 celsius aesthetic pastel kitchen setup",
    warmerTitle: " Máy Hâm Sữa & Tiệt Trùng Hơi Nước Mamalove ",
    warmerCondition: " Độ mới 92% ",
    warmerTemperature: " Màn hình LED 37°C chuẩn ",
    warmerItem: requireCartItem("product-mamalove-cart"),
    standardService: "Giao hàng Tiêu Chuẩn Mamihub",
    standardEstimateAt: "2026-10-03T14:00:00+07:00",
    standardEstimateEndAt: "2026-10-03T17:00:00+07:00",
    standardFee: 25000,
    shippingDiscountLabel: 60000,
  };

export const mockCheckoutSummaryData: CheckoutSummaryData = {
  totals: mockCheckoutTotals,
  itemCountLabel: 3,
  shippingLabel: "Phí vận chuyển (2 kiện)",  submitLabel: 2005000,
};

export const mockCheckoutCPaymentMethodsData: CheckoutCPaymentMethodsData = {
  escrowMethod: "escrow",
  codMethod: "cod",
  cardMethod: "card",
};

export const mockCheckoutPageData: CheckoutPageData = {
  sealFee: 0,
};
