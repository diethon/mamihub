import {
  requireInspection,
  requireCourier,
  requireProduct,
  requireUser,
} from "./selectors";

import type {
  InspectionTopHeroEscrowBannerBreadcrumbData,
  InspectionPageData,
  InspectionSummaryData,
  InspectionInteractiveCoInspectionChecklistCardData,
} from "../../types/screens";

export const mockInspectionTopHeroEscrowBannerBreadcrumbData: InspectionTopHeroEscrowBannerBreadcrumbData =
  {
    inspection: requireInspection("inspection-express"),
    orderLabel: "Đơn #MB-89240185",
  };

export const mockInspectionPageData: InspectionPageData = {
  courier: requireCourier("courier-tran-van-nam"),
  inspection: requireInspection("inspection-express"),
  thuHang: requireUser("user-thu-hang"),
  stroller: requireProduct("product-aprica-karoon"),
  successDescription: 1450000,
  inspectionStatus: " ĐÃ GIAO TẬN NƠI · ĐANG ĐỒNG KIỂM ",
  parcelLabel: "Kiện 1/2",

  courierService: "Mamihub Express",

  deliveryCompliance:
    " Tài xế đã gõ cửa nhẹ nhàng theo lời dặn, tránh bấm chuông làm gián đoạn giấc ngủ trưa của em bé (12h - 14h). ",
  sealPhotoDescription:
    "Close up photograph of intact silver tamper-evident security seal on cardboard package for mother and baby essentials with clear Mamihub stamp",
  sealPhoto: "/assets/images/c18ac3281be97149.jpg",
  sealPhotoAlt:
    "Close up photograph of intact silver tamper-evident security seal on cardboard package for mother and baby essentials with clear Mamihub stamp",
  exteriorPhotoAlt: "Xe đẩy Aprica Karoon Air hồng pastel đồng kiểm",
  exteriorPhoto: "/assets/images/868f73b225b5dddd.jpg",
  foldPhotoDescription:
    "Vietnamese mother testing folded compact baby stroller mechanism right at modern apartment door with friendly smiling courier watching politely",
  foldPhoto: "/assets/images/a0f69dd72876c62b.jpg",
  foldPhotoAlt:
    "Vietnamese mother testing folded compact baby stroller mechanism right at modern apartment door with friendly smiling courier watching politely",
  sellerAvatarDescription:
    "Sweet Vietnamese young mother smiling with her baby avatar photo in soft gentle natural lighting",
  sellerAvatar: "/assets/images/f41c14c119f8ffbc.jpg",
  sellerAvatarAlt:
    "Sweet Vietnamese young mother smiling with her baby avatar photo in soft gentle natural lighting",
  sellerRating: " Mẹ Uy Tín 5.0★ ",
  sellerLocation: "Khu đô thị Văn Quán, Hà Đông • Tham gia 2 năm",
  sellerSupportLabel: " Hỏi mẹ Hằng cách dùng ",
  strollerImageAlt: "Xe đẩy Aprica Karoon Air",
  strollerTitle:
    " Xe đẩy du lịch gấp gọn Aprica Karoon Air siêu nhẹ 3.9kg bản hồng pastel ",
  strollerVariant: "Phân loại: Hồng Pastel",
  strollerAge: "Phù hợp: Bé 1 - 36 tháng",
  strollerPackaging: "Bọc khí 3 lớp",
  escrowAmount: 1450000,
  escrowReleaseDescription:
    " sẽ chuyển thẳng đến ví Mẹ Thu Hằng. Mẹ vẫn nhận đầy đủ ",
};

export const mockInspectionSummaryData: InspectionSummaryData = {
  escrowSellerDescription: "Mẹ Hằng nhận tiền, mẹ bảo hành 48h",
  subtotalLabel: "Tiền hàng (Xe Aprica Karoon):",
  subtotal: 1450000,
  shipping: 35000,
  shippingDiscount: 35000,
  inspectionFeeLabel: 0,
  total: 1450000,
  paymentMethod: "Đã thanh toán qua QR Napas247",
  courierReviewLabel: "Shipper Trần Nam:",
  sellerReviewLabel: "Mẹ Thu Hằng:",
};

export const mockInspectionInteractiveCoInspectionChecklistCardData: InspectionInteractiveCoInspectionChecklistCardData =
  {
    criteriaCountDescription: 4,
    criteriaProgressLabel: " 4/4 Tiêu chí đạt chuẩn ",
  };
