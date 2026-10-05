import type { CardPresentation } from "../../types/cards";

export const mockReferenceTime = "2026-10-02T15:00:00+07:00";
// Preserve the existing prototype's card destination until the interaction task.
export const mockDetailProductId = "product-aprica-karoon";
export const flashDealsIds: string[] = [
  "product-001",
  "product-002",
  "product-003",
];
export const homeProductsIds: string[] = [
  "product-004",
  "product-005",
  "product-006",
  "product-007",
];
export const searchProductsIds: string[] = [
  "product-008",
  "product-009",
  "product-010",
  "product-011",
  "product-012",
  "product-013",
];
export const guestProductsIds: string[] = [
  "product-014",
  "product-015",
  "product-016",
  "product-017",
];
export const sellerProductsIds: string[] = [
  "product-018",
  "product-019",
  "product-020",
  "product-021",
];
export const relatedProductsIds: string[] = [
  "product-022",
  "product-023",
  "product-024",
  "product-025",
];
export const cartRecommendationsIds: string[] = [
  "product-026",
  "product-027",
  "product-028",
  "product-029",
];

export const mockCardPresentation: Record<string, CardPresentation> = {
  "product-001": {
    location: "Hà Nội",
    dateFormat: "LONG",
    discountVariant: "NEGATIVE",
    discountPercentage: 41,
  },
  "product-002": {
    location: "TP. HCM",
    dateFormat: "LONG",
    discountVariant: "NEGATIVE",
    discountPercentage: 30,
  },
  "product-003": {
    location: "Đà Nẵng",
    dateFormat: "LONG",
    discountVariant: "NEGATIVE",
    discountPercentage: 33,
  },
  "product-004": {
    location: "Cầu Giấy",
    dateFormat: "COMPACT",
  },
  "product-005": {
    location: "Q.3, HCM",
    dateFormat: "COMPACT",
  },
  "product-006": {
    location: "Bình Thạnh",
    dateFormat: "COMPACT",
  },
  "product-007": {
    location: "Đống Đa",
    dateFormat: "COMPACT",
  },
  "product-008": {
    verification: "Đã tiệt trùng bằng tia cực tím",
    verificationIcon: "verified",
    category: "Xe đẩy du lịch",
    ageRange: "0 - 36 tháng",
    sellerInitials: null,
    discountVariant: "SAVINGS",
    discountPercentage: 62,
  },
  "product-009": {
    verification: "Cotton Organic chuẩn xuất Nhật",
    verificationIcon: "eco",
    category: "Quần áo sơ sinh",
    ageRange: "Size 3 - 6M",
    sellerInitials: "M",
    discountVariant: "FREESTORE",
  },
  "product-010": {
    verification: "Đầy đủ phụ kiện & hộp zin",
    verificationIcon: "check_circle",
    category: "Thiết bị mẹ bé",
    ageRange: "Còn BH 8 tháng",
    sellerInitials: "L",
    discountVariant: "SAVINGS",
    discountPercentage: 47,
  },
  "product-011": {
    verification: null,
    verificationIcon: null,
    category: "Ghế ăn dặm",
    ageRange: "6 tháng - 4 tuổi",
    sellerInitials: "K",
    discountVariant: "SAVINGS",
    discountPercentage: 51,
  },
  "product-012": {
    verification: null,
    verificationIcon: null,
    category: "Nôi cũi & Giường",
    ageRange: "0 - 12 tháng",
    sellerInitials: "A",
    discountVariant: "SAVINGS",
    discountPercentage: 44,
  },
  "product-013": {
    verification: null,
    verificationIcon: null,
    category: "Đồ chơi giáo dục",
    ageRange: "Montessori 1-3Y",
    sellerInitials: "H",
    discountVariant: "FREE_SHIPPING",
  },
  "product-014": {
    icon: "sanitizer",
    verification: " Đã khử khuẩn UV ",
    location: " Mẹ Thùy Dương (Cầu Giấy) ",
    dateFormat: "LONG",
  },
  "product-015": {
    icon: "medical_services",
    verification: " Thay van mới 100% ",
    location: " Mẹ Phương Mai (Đống Đa) ",
    dateFormat: "LONG",
  },
  "product-016": {
    icon: "sanitizer",
    verification: " Đã khử khuẩn UV ",
    location: " Mẹ Ngọc Anh (Tây Hồ) ",
    dateFormat: "LONG",
  },
  "product-017": {
    icon: "verified_user",
    verification: " Chính hãng 100% ",
    location: " Mẹ Khánh Linh (Hà Đông) ",
    dateFormat: "TODAY",
  },
  "product-018": {
    icon: "history",
    note: " Dùng 3 lần du lịch ",
  },
  "product-019": {
    icon: "check",
    note: " Bóng UV vừa thay mới ",
  },
  "product-020": {
    icon: "health_and_safety",
    note: " Đã khử khuẩn cồn ",
  },
  "product-021": {
    icon: "card_giftcard",
    note: " Full hộp nguyên vẹn ",
  },
  "product-022": {
    location: "Cầu Giấy",
    rating: 4.9,
    weightKg: 4.2,
  },
  "product-023": {
    location: "Thanh Xuân",
    rating: 5,
    weightKg: 3.8,
  },
  "product-024": {
    location: "Hoàn Kiếm",
    rating: 5,
    weightKg: 6,
  },
  "product-025": {
    location: "Long Biên",
    rating: 4.8,
    weightKg: 6.9,
  },
  "product-026": {},
  "product-027": {},
  "product-028": {},
  "product-029": {},
};
