import { mockReferenceTime } from "./feeds";
import { mockProfile } from "./profile";

import { requireReview, requireProduct, requireUser } from "./selectors";
import type {
  ProfilePageData,
  ProfileUserProfileHeaderCardData,
  ProfileListingsData,
  ProfileCommunityData,
} from "../../types/screens";

export const mockProfilePageData: ProfilePageData = {
  profile: mockProfile,

  purchaseCountLabel: 18,
  newOrdersLabel: "4 mới",
  favoriteCountLabel: 12,
  reviewCountLabel: 86,
};

export const mockProfileUserProfileHeaderCardData: ProfileUserProfileHeaderCardData =
  {
    profile: mockProfile,
    maiAnh: requireUser("user-mai-anh"),

    reviewCountLabel: 86,
    location: " Q. Cầu Giấy, Hà Nội ",

    responseLabel: " Phản hồi 5 phút (99%) ",
    activeListingCount: 6,

    satisfaction: 98,
  };

export const mockProfileListingsData: ProfileListingsData = {
  stroller: requireProduct("product-aprica-profile"),
  warmer: requireProduct("product-mamalove-profile"),
  bodySuit: requireProduct("product-nous-profile"),
  allCountLabel: 6,
  activeCountLabel: 5,
  depositCountLabel: 1,
  strollerImageAlt: "Xe đẩy gấp gọn Aprica Karoon Air",
  strollerCondition: " Mới 95% ",
  strollerSanitization: " Đã thanh trùng ",
  strollerTitle: " Xe đẩy du lịch gấp gọn Aprica Karoon Air siêu nhẹ 3.9kg ",
  strollerStatus: " Đang hiển thị ",
  strollerDescription:
    " Màu hồng phấn pastel, bánh xe xoay 360 êm ru, đệm thoáng khí Mamolu chống gù, bé dùng 4 tháng. ",
  strollerDiscount: 55,
  strollerViewsLabel: " 240 lượt xem ",
  strollerFavoriteCountLabel: 15,
  strollerInquiryCountLabel: 3,
  warmerImageAlt: "Máy hâm sữa và tiệt trùng hơi nước Mamalove",
  warmerCondition: " Mới 99% Fullbox ",
  warmerWarranty: " Còn bảo hành 8T ",
  warmerTitle:
    " Máy hâm sữa và tiệt trùng hơi nước thông minh Mamalove (Màn hình Led cảm ứng 37°C) ",
  warmerStatus: " Đang hiển thị ",
  warmerDescription:
    " Đầy đủ phụ kiện nắp chụp tiệt trùng, còn nguyên hộp xốp, mẹ chỉ dùng đợt cữ sơ sinh tháng đầu. ",
  warmerDiscount: 53,
  warmerViewsLabel: " 182 lượt xem ",
  warmerFavoriteCountLabel: 21,
  warmerMessageCountLabel: 5,
  bodySuitImageDescription:
    "Tender pastel organic cotton baby bodysuits set neatly folded on a soft cream linen blanket, decorated with tiny dried flowers and natural warm sunlight, clean Korean minimalist baby aesthetics",
  bodySuitImageAlt:
    "Tender pastel organic cotton baby bodysuits set neatly folded on a soft cream linen blanket, decorated with tiny dried flowers and natural warm sunlight, clean Korean minimalist baby aesthetics",
  bodySuitCondition: " Chưa qua sử dụng ",
  bodySuitDeposit: " Đã nhận cọc COD ",
  bodySuitTitle:
    " Combo 5 bộ Bodysuit cộc tay sợi tre Organic Nous cho bé 3-6 tháng ",
  bodySuitStatus: " Chờ ship ",
  bodySuitDescription:
    " Bé nhà mình được tặng trùng size không mặc tới, nguyên tem tag 100%, chất vải xô mát mịn thấm hút mồ hôi. ",
  bodySuitViewsLabel: " 312 lượt xem ",
  bodySuitFavoriteCountLabel: 28,
};

export const mockProfileCommunityData: ProfileCommunityData = {
  referenceTime: mockReferenceTime,
  firstReview: requireReview("review-purchase-3"),
  secondReview: requireReview("review-purchase-4"),
  thuHang: requireUser("user-thu-hang"),
  unreadCountLabel: 3,
  thuHangInitials: " TH ",
  thuHangPreviewAt: "2026-10-02T07:58:00.000Z",
  thuHangPreview:
    ' "Mom ơi xe Aprica có bớt tiền ship về Hà Đông được không mom?" ',
  discountOfferLabel: 50000,
  linhNgaInitials: " LN ",
  linhNgaName: "Linh Nga (Bé Sữa)",
  linhNgaPreviewAt: "2026-10-02T07:42:00.000Z",
  linhNgaPreview:
    ' "Máy hâm sữa tiệt trùng cắm điện 220V bình thường đúng ko bạn?" ',
  phuongThaoInitials: " PT ",
  phuongThaoName: "Phương Thảo (Cầu Giấy)",
  phuongThaoPreviewAt: "2026-10-02T07:00:00.000Z",
  phuongThaoPreview:
    ' "Đã chuyển khoản cọc đơn 5 bodysuit mom nhé, check giúp mình." ',
  reviewCountLabel: 86,
  rating: 4.9,
  satisfaction: 99.2,
  firstReviewerName: "Mẹ Đậu Đậu",

  firstReviewProduct: requireProduct("product-review-003"),
  secondReviewerName: "Mẹ bé Cam",

  secondReviewProduct: requireProduct("product-review-004"),
  reuseImpactDescription:
    " Mẹ Mai Anh đã cùng 42 gia đình khác tái sử dụng đồ sơ sinh an toàn, giảm thiểu hơn 85kg rác thải nhựa mẹ & bé trong năm 2024. ",
};
