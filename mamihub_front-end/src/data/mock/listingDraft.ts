import type {
  ListingDraft,
  LocationOption,
  CategoryOption,
} from "../../types/listingDraft";

export const mockListingDraft: ListingDraft = {
  productId: "product-listing-draft",

  ageRangeMonths: {
    min: 3,
    max: 6,
  },
  cityId: "city-hanoi",
  districtId: "district-caugiay",
  allowInspection: true,
  allowCod: true,
};
export const mockCategoryOptions: CategoryOption[] = [
  {
    categoryId: "category-quan-ao-be",
    label: "Quần áo sơ sinh & Trẻ nhỏ",
  },
  {
    categoryId: "category-xe-day",
    label: "Xe đẩy, Địu & Phụ kiện di chuyển",
  },
  {
    categoryId: "category-ghe-an",
    label: "Ghế ăn dặm & Dụng cụ tập ăn",
  },
  {
    categoryId: "category-do-choi",
    label: "Đồ chơi giáo dục & Vận động",
  },
  {
    categoryId: "category-sua-va-dinh-duong",
    label: "Sữa & Thực phẩm ăn dặm",
  },
  {
    categoryId: "category-do-dung-me",
    label: "Đồ dùng cho mẹ bầu & Sau sinh",
  },
  {
    categoryId: "category-bim-va-ve-sinh",
    label: "Bỉm, Tã & Đồ vệ sinh bé",
  },
];
export const mockLocationOptions: LocationOption[] = [
  {
    id: "city-hanoi",
    name: "Hà Nội",
  },
  {
    id: "city-hcm",
    name: "TP. Hồ Chí Minh",
  },
  {
    id: "city-danang",
    name: "Đà Nẵng",
  },
  {
    id: "city-haiphong",
    name: "Hải Phòng",
  },
  {
    id: "city-cantho",
    name: "Cần Thơ",
  },
  {
    id: "district-caugiay",
    name: "Quận Cầu Giấy",
    parentId: "city-hanoi",
  },
  {
    id: "district-badinh",
    name: "Quận Ba Đình",
    parentId: "city-hanoi",
  },
  {
    id: "district-dongda",
    name: "Quận Đống Đa",
    parentId: "city-hanoi",
  },
  {
    id: "district-thanhxuan",
    name: "Quận Thanh Xuân",
    parentId: "city-hanoi",
  },
  {
    id: "district-namtuliem",
    name: "Quận Nam Từ Liêm",
    parentId: "city-hanoi",
  },
];
