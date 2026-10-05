import { requireReview, requireProduct } from "./selectors";
import { mockReferenceTime } from "./feeds";
import type {
  ProductDetailPageData,
  ProductDetailRightColumnData,
  ProductDetailLeftColumnData,
  ProductDetailBottomSectionData,
} from "../../types/screens";

export const mockProductDetailPageData: ProductDetailPageData = {
  categoryLabel: "Xe đẩy & Ghế ngồi",
  breadcrumbTitle: "Xe đẩy du lịch gấp gọn Pastel",
  viewerCountLabel: 142,
  listingCodeLabel: " Mã tin: #MB-88492 ",
};

export const mockProductDetailRightColumnData: ProductDetailRightColumnData = {
  product: requireProduct("product-aprica-karoon"),
  conditionLabel: " Độ mới: 95% (Như mới) ",
  location: " Hà Đông, Hà Nội ",
  brandDescription: "Thương hiệu cao cấp nội địa Hàn, phiên bản du lịch 2024",
  discount: 70,
  sellerAvatarDescription:
    "Warm friendly Vietnamese mother smiling gently with natural warm daylight background, high quality portrait",
  sellerAvatar: "/assets/images/14666b87a5e12b00.jpg",
  sellerAvatarAlt:
    "Warm friendly Vietnamese mother smiling gently with natural warm daylight background, high quality portrait",
  sellerName: "Mẹ Thu Hằng",
  sellerRating: " 5.0 (38) ",
  sellerBio: "Bé Bắp (2.5 tuổi)",
  sellerResponse: "Phản hồi: ~5 phút",
  sellerChatLabel: " Nhắn tin hỏi mẹ Hằng ",
};

export const mockProductDetailLeftColumnData: ProductDetailLeftColumnData = {
  referenceTime: mockReferenceTime,
  firstReviewProduct: requireProduct("product-review-001"),
  secondReviewProduct: requireProduct("product-review-002"),
  firstReview: requireReview("review-purchase-1"),
  secondReview: requireReview("review-purchase-2"),
  product: requireProduct("product-aprica-karoon"),
  mainImageAlt: "Xe đẩy du lịch gấp gọn siêu nhẹ 3.9kg pastel cho bé",
  photoAuthenticity: " Ảnh thật 100% người mẹ chụp ",
  sanitization: " Đã tiệt trùng UV-C an toàn ",
  galleryCountLabel: " 1 / 5 hình ảnh ",
  overviewImageAlt: "Góc chụp toàn diện xe đẩy pastel",
  fabricImageDescription:
    "Close up photograph of baby stroller fabric texture in soft pastel pink showing pristine clean woven cotton padding with zero stains, warm soft studio natural lighting",
  fabricImage: "/assets/images/f3718e410652d41e.jpg",
  fabricImageAlt:
    "Close up photograph of baby stroller fabric texture in soft pastel pink showing pristine clean woven cotton padding with zero stains, warm soft studio natural lighting",
  wheelImageDescription:
    "Detailed macro view of smooth rolling wheels and lightweight champagne aluminum frame joints of a modern infant stroller with safety brake pedal clean and free of dust",
  wheelImage: "/assets/images/c84e675cf0e856c1.jpg",
  wheelImageAlt:
    "Detailed macro view of smooth rolling wheels and lightweight champagne aluminum frame joints of a modern infant stroller with safety brake pedal clean and free of dust",
  foldImageDescription:
    "Stroller folded compactly standing upright next to a gentle nursery shelf, showing how small and lightweight the 3.9kg fold is in a soft sunlit modern apartment",
  foldImage: "/assets/images/b5c192a263b389a0.jpg",
  foldImageAlt:
    "Stroller folded compactly standing upright next to a gentle nursery shelf, showing how small and lightweight the 3.9kg fold is in a soft sunlit modern apartment",
  approvedAt: "2025-10-14T00:00:00+07:00",
  exteriorCondition: "Ngoại quan 95%",
  exteriorInspection:
    "Vải đệm hồng phấn mới tinh, không xước rách, không ố vàng.",
  frameCondition: "Khung sườn trơn",
  frameInspection: "Khớp gập mở nhẹ êm, bánh xoay 360° có giảm chấn ổn định.",
  sanitizationMethod: "Khử trùng UV-C",
  sanitizationInspection:
    "Xử lý buồng sấy nhiệt 55°C an toàn tuyệt đối với làn da sơ sinh.",
  accessoryCondition: "Đầy đủ phụ kiện",
  accessoryInspection:
    "Kèm túi đựng máy bay, áo mưa che sương và đệm lót thông hơi.",
  sellerStoryTitle: "Tâm sự từ Mẹ Thu Hằng",
  sellerStoryIntro:
    ' "Chào các mẹ, chiếc xe này mẹ mua đợt đón bé Bắp du lịch Đà Nẵng lúc bé 7 tháng. Điểm ưng ý nhất là xe nặng chỉ ',
  sellerStoryWeight: "3.9kg",
  sellerStoryTravel:
    ', mẹ 1 tay vừa bế con vừa bấm nút gấp xe gọn trơn tru để xếp lên khoang hành lý máy bay hoặc cốp taxi rất nhẹ nhàng." ',
  sellerStoryConclusion:
    ' "Hiện tại bé Bắp nhà mình đã gần 3 tuổi, thích chạy nhảy và chuyển sang đi xe chòi chân nên mẹ muốn thanh lý lại cho mẹ nào chuẩn bị sinh hoặc có con nhỏ dưới 2 tuổi. Toàn bộ đệm vải mẹ đã tháo giặt bằng nước giặt hữu cơ Arau Baby dịu nhẹ và phơi nắng tự nhiên thơm tho. Mẹ tặng kèm luôn chiếc móc treo bình sữa xinh xắn mẹ mua riêng bên Hàn nhé!" ',
  cleaningMethod: " Nước giặt hữu cơ cho bé ",
  householdConditions: " Nhà không khói thuốc / không thú cưng ",
  includedGift: " Tặng móc treo túi & bình sữa ",
  weight: "3.9 kg (Siêu nhẹ)",
  ageRange: "0 - 36 tháng tuổi",
  reclineAngle: "100° - 175° (Có thể nằm thẳng)",
  maximumLoad: "Tối đa 15 - 18 kg",
  foldMechanism: "1 chạm tự đứng thông minh",
  frameMaterial: "Hợp kim nhôm hàng không 6061",
  canopyProtection: "UPF 50+ chống tia UV 99%",
  foldedDimensions: "44 x 22 x 52 cm",
  sellerReviewsDescription: "Tất cả giao dịch trước của Mẹ Thu Hằng",
  sellerRating: 5,
  sellerReviewCount: 38,
  firstReviewerInitials: " MT ",
  firstReviewerName: "Mẹ Mai Trâm (Cầu Giấy)",

  secondReviewerInitials: " LA ",
  secondReviewerName: "Mẹ Lan Anh (Đống Đa)",
};

export const mockProductDetailBottomSectionData: ProductDetailBottomSectionData =
  {
    sellerListingsTitle: "Đồ dùng khác từ Mẹ Thu Hằng",
    sellerListingsDescription:
      "Bé Bắp lớn rồi nên mẹ nhượng lại các món 6-24 tháng giá hạt dẻ",
    sellerListingCountLabel: 6,
  };
