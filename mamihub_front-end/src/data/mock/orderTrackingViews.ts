import { requireOrderItem } from "./selectors";
import {
  requireShipment,
  requireOrder,
  requireAddress,
  requireProduct,
  requireUser,
} from "./selectors";

import type {
  OrderSummaryData,
  OrderTrackingSuccessHeaderCardData,
  OrderTrackingShippingBabySleepProtectionData,
  OrderTrackingMultiSellerShipmentsTrackingData,
} from "../../types/screens";

import { mockCheckoutTotals } from "./cart";

export const mockOrderSummaryData: OrderSummaryData = {
  totals: mockCheckoutTotals,
  itemCountLabel: 3,
  subtotalLabel: "Tạm tính hàng (3 món):",
  shippingLabel: "Phí vận chuyển (2 kiện):",
};

export const mockOrderTrackingSuccessHeaderCardData: OrderTrackingSuccessHeaderCardData =
  {
    order: requireOrder("MB-89240185"),

    sellerAcknowledgement:
      " 2 mẹ bán đã nhận được đơn và đang chuẩn bị khử trùng đóng gói an toàn cho bé. Mẹ hoàn toàn yên tâm vì tiền chỉ được chuyển cho người bán khi mẹ đã đồng kiểm hài lòng! ",
  };

export const mockOrderTrackingShippingBabySleepProtectionData: OrderTrackingShippingBabySleepProtectionData =
  {
    address: requireAddress("address-thu-ha-home"),
    totals: mockCheckoutTotals,

    paymentMethod: "Ví Mamihub Escrow / QR Napas 247",
    paymentStatus:
      " Trạng thái: Đã thanh toán & sàn Mamihub đang tạm giữ an toàn ",
    quietHoursLabel: "Đã bật: Bảo vệ cữ ngủ của bé (12h - 14h)",
    deliveryInstructions:
      " Shipper Mamihub cam kết gọi điện trước 15 phút, không bấm chuông cửa, gõ cửa nhẹ nhàng để tránh đánh thức bé yêu. ",
  };

export const mockOrderTrackingMultiSellerShipmentsTrackingData: OrderTrackingMultiSellerShipmentsTrackingData =
  {
    expressShipment: requireShipment("shipment-express"),
    standardShipment: requireShipment("shipment-standard"),
    thuHang: requireUser("user-thu-hang"),
    stroller: requireProduct("product-aprica-karoon"),
    bodySuit: requireProduct("product-nous-cart"),
    warmer: requireProduct("product-mamalove-cart"),
    parcelHeading: " Lộ trình 2 kiện hàng theo người bán ",
    parcelDescription:
      "Đơn hàng được chia thành 2 kiện tương ứng với 2 mẹ bán để tối ưu thời gian giao",
    parcelCountLabel: 2,
    thuHangInitials: " TH ",
    thuHangRating: " Mẹ Uy Tín 5★ ",
    thuHangLocation: " Hà Đông, Hà Nội • Cách mẹ 3.2km ",
    expressParcelLabel: "Kiện 1/2",
    expressService: "Mamihub Express (Hỏa tốc hẹn giờ)",

    expressEstimateAt: "2026-10-03T09:00:00+07:00",
    expressEstimateEndAt: "2026-10-03T10:30:00+07:00",

    expressConfirmedDescription:
      "Hệ thống đã gửi thông báo xác nhận và tạo mã đóng gói vô trùng cho người bán.",

    expressProcessingSeller: " Mẹ Thu Hằng đang tiến hành ",
    expressProcessingActivity: "khử trùng đồ dùng bằng tia UV",
    expressPackingDescription:
      " & bọc màng khí chống sốc 3 lớp trước khi bàn giao bưu tá. ",

    expressPickupDescription:
      "Tài xế chuyên biệt vận chuyển đồ dùng em bé nhận hàng tại nhà người bán.",

    expressDeliveryEndAt: "2026-10-03T10:30:00+07:00",
    expressDeliveryDescription:
      "Shipper giao đến Tòa S2.05 VinHomes, mẹ kiểm tra xe đẩy ưng ý mới hoàn tất.",
    strollerImageAlt: "Xe đẩy du lịch Aprica Karoon Air",
    strollerCondition: "Mới 95%",
    strollerSanitization: " Đã khử trùng UV ",
    strollerTitle:
      " Xe đẩy du lịch Aprica Karoon Air 3.9kg Pastel (Gấp gọn siêu êm) ",
    strollerItem: requireOrderItem("MB-89240185", "product-aprica-karoon"),
    maiAnhInitials: " MA ",
    maiAnhName: "Mẹ Nguyễn Mai Anh (Bé Bon)",
    maiAnhBadge: " Mẹ Chu Đáo ",
    maiAnhLocation: " Cầu Giấy, Hà Nội • Cách mẹ 1.8km ",
    maiAnhChatLabel: " Nhắn tin cho Mẹ Mai Anh ",
    standardParcelLabel: "Kiện 2/2",
    standardService: "Giao hàng Tiêu chuẩn Mamihub",

    standardEstimateAt: "2026-10-03T14:30:00+07:00",
    standardEstimateEndAt: "2026-10-03T17:00:00+07:00",

    standardConfirmedDescription:
      "Người bán đã bấm xác nhận gói hàng sẵn sàng.",

    standardProcessingSeller: " Người bán đã chuẩn bị hàng & đóng gói trong ",
    standardPackaging: "túi zip vô trùng Mamihub Seal",
    standardPackingDescription: " kèm thư tay hướng dẫn sử dụng máy hâm sữa. ",

    standardPickupDescription:
      "Tập kết về trung tâm phân loại điều phối Tây Mỗ.",

    standardDeliveryDescription:
      "Kiểm tra vải organic Nous và cắm điện thử máy hâm sữa trước khi nhận.",
    standardItemCountLabel: 2,
    bodySuitImageAlt: "Combo Set Body Suit Nous Cotton Kèm Yếm Gấu",
    bodySuitCondition: "Mới 99% - Còn tag",
    bodySuitSize: "Size 3-6M",
    bodySuitTitle: " Combo Set Body Suit Nous Cotton Kèm Yếm Gấu ",
    bodySuitItem: requireOrderItem("MB-89240185", "product-nous-cart"),
    warmerImageAlt: "Máy Hâm Sữa & Tiệt Trùng Mamalove LED 37°C",
    warmerCondition: "Mới 98%",
    warmerWarranty: " Còn bảo hành 6T ",
    warmerTitle: " Máy Hâm Sữa & Tiệt Trùng Mamalove LED 37°C Giữ Nhiệt Chuẩn ",
    warmerItem: requireOrderItem("MB-89240185", "product-mamalove-cart"),
  };
