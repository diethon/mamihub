import { requireCategoryOption, requireLocation } from "./selectors";
import { mockListingDraft } from "./listingDraft";
import type { ListingFormData, ListingPreviewData } from "../../types/screens";
import { requireProduct } from "./selectors";

export const mockListingFormData: ListingFormData = {
  draft: mockListingDraft,
  product: requireProduct("product-listing-draft"),
  photoCountLabel: "1 / 8 ảnh",
  imageAlt: "Set đồ body gấu kèm yếm xinh cho bé",
  maximumPhotoSize: 15,
  remainingPhotosLabel: 6,
  titleCharacterCount: 48,
  clothingCategoryLabel: requireCategoryOption("category-quan-ao-be").label,
  travelCategoryLabel: requireCategoryOption("category-xe-day").label,
  feedingCategoryLabel: requireCategoryOption("category-ghe-an").label,
  toyCategoryLabel: requireCategoryOption("category-do-choi").label,
  nutritionCategoryLabel: requireCategoryOption("category-sua-va-dinh-duong")
    .label,
  motherCategoryLabel: requireCategoryOption("category-do-dung-me").label,
  hygieneCategoryLabel: requireCategoryOption("category-bim-va-ve-sinh").label,
  newConditionLabel: " Mới nguyên tem ",
  likeNewConditionLabel: "Như mới (95-99%)",
  goodConditionLabel: " Tốt (80-90%) ",
  usedConditionLabel: " Đã dùng nhiều ",
  selectedAgeLabel: "3 - 6 tháng",
  newbornAgeLabel: "0 - 3 tháng",
  olderAgeLabel: "6 - 12 tháng",
  discountLabel: "Tiết kiệm 45%",

  sanitizationAttribute: "+ Đã thanh trùng bằng UV",
  boxAttribute: "+ Còn hộp gốc",
  cleaningAttribute: "+ Đã giặt sạch thơm tho",
  authenticityAttribute: "+ Chính hãng 100%",
  hanoiOption: requireLocation("city-hanoi").name,
  hcmOption: requireLocation("city-hcm").name,
  danangOption: requireLocation("city-danang").name,
  haiphongOption: requireLocation("city-haiphong").name,
  canthoOption: requireLocation("city-cantho").name,
  caugiayOption: requireLocation("district-caugiay").name,
  badinhOption: requireLocation("district-badinh").name,
  dongdaOption: requireLocation("district-dongda").name,
  thanhxuanOption: requireLocation("district-thanhxuan").name,
  namtuliemOption: requireLocation("district-namtuliem").name,
};

export const mockListingPreviewData: ListingPreviewData = {
  product: requireProduct("product-listing-draft"),
  imageAlt: "Preview món đồ mẹ đăng bán",
  conditionLabel: "Như mới (95-99%)",
  sizeLabel: " Size 3-9m ",
  discountLabel: "-45%",
  descriptionExcerpt:
    " Bé nhà mình trộm vía tăng cân nhanh nên chỉ mặc đúng 2 lần đi tiêm phòng. Chất vải cotton organic 100% cực kỳ mềm mại... ",
  location: "Cầu Giấy, Hà Nội",
  sanitizationLabel: "Đã thanh trùng",
  sellerAvatarAlt: "Mẹ Mai Anh",
  sellerAvatar: "/assets/images/b3ad457c3372293b.jpg",
  sellerName: "Mẹ Mai Anh",
  sellerRatingLabel: 18,
};
