import type { CSSProperties } from "react";
import type { IconName } from "../components/common/Icon";
import diaperImage from "../assets/categories/diaper.webp";
import healthcareImage from "../assets/categories/healthcare.webp";
import toysImage from "../assets/categories/toys.webp";
import momImage from "../assets/categories/mom.webp";
import newbornImage from "../assets/categories/newborn.webp";
import highChairImage from "../assets/categories/high-chair.webp";
import clothesImage from "../assets/categories/clothes.webp";
import nutritionImage from "../assets/categories/nutrition.webp";
import babyDeviceImage from "../assets/categories/baby-device.webp";
import strollerImage from "../assets/categories/stroller.webp";
export interface CategoryAppearance {
  iconClassName: string;
  style: CSSProperties;
  icon: IconName;
  image?: string;
  imageAlt?: string;
  imageClassName?: string;
  imageBackground?: "pink" | "blush" | "peach" | "cream";
}
export const categoryAppearance: Record<string, CategoryAppearance> = {
  "category-sua-va-dinh-duong": {
    image: nutritionImage,
    imageAlt: "Bình sữa, hộp đựng sữa và bát ăn dặm màu kem hồng pastel",
    imageClassName: "object-contain",
    imageBackground: "cream",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-secondary-container flex items-center justify-center text-primary group-hover:scale-105 transition-transform mb-3",
    style: {
      fontVariationSettings: "'FILL' 1",
    },
    icon: "graph_7",
  },
  "category-bim-va-ve-sinh": {
    image: diaperImage,
    imageAlt: "Bỉm trắng, khăn ướt và chai dưỡng da em bé màu pastel",
    imageClassName: "object-contain",
    imageBackground: "pink",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-primary-fixed flex items-center justify-center text-primary-container group-hover:scale-105 transition-transform mb-3",
    style: {},
    icon: "sanitizer",
  },
  "category-quan-ao-be": {
    image: clothesImage,
    imageAlt: "Quần áo sơ sinh gấp gọn và đôi tất nhỏ màu kem hồng",
    imageClassName: "object-contain",
    imageBackground: "blush",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed-variant group-hover:scale-105 transition-transform mb-3",
    style: {},
    icon: "checkroom",
  },
  "category-do-choi": {
    image: toysImage,
    imageAlt: "Vòng gỗ xếp chồng pastel, khối gỗ và thỏ đồ chơi nhỏ",
    imageClassName: "object-contain",
    imageBackground: "peach",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-tertiary-fixed flex items-center justify-center text-tertiary group-hover:scale-105 transition-transform mb-3",
    style: {},
    icon: "toys",
  },
  "category-xe-day": {
    image: strollerImage,
    imageAlt: "Xe đẩy em bé cao cấp màu kem với đệm hồng pastel",
    imageClassName: "object-contain",
    imageBackground: "pink",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-secondary-container flex items-center justify-center text-primary group-hover:scale-105 transition-transform mb-3",
    style: {},
    icon: "stroller",
  },
  "category-ghe-an": {
    image: highChairImage,
    imageAlt: "Ghế ăn dặm màu kem với khay trắng và đệm hồng pastel",
    imageClassName: "object-contain",
    imageBackground: "cream",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center text-secondary group-hover:scale-105 transition-transform mb-3",
    style: {},
    icon: "chair",
  },
  "category-do-so-sinh": {
    image: newbornImage,
    imageAlt: "Bình sữa, ti giả, chăn gấp và mũ sơ sinh màu kem hồng",
    imageClassName: "object-contain",
    imageBackground: "pink",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-primary-fixed-dim flex items-center justify-center text-on-primary-fixed group-hover:scale-105 transition-transform mb-3",
    style: {},
    icon: "child_friendly",
  },
  "category-do-dung-me": {
    image: momImage,
    imageAlt: "Bộ máy hút sữa điện và bình trữ sữa màu kem hồng cho mẹ",
    imageClassName: "object-contain",
    imageBackground: "cream",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-secondary-container flex items-center justify-center text-primary group-hover:scale-105 transition-transform mb-3",
    style: {},
    icon: "pregnant_woman",
  },
  "category-cham-soc-suc-khoe": {
    image: healthcareImage,
    imageAlt: "Nhiệt kế, dụng cụ hút mũi và túi sơ cứu em bé màu pastel",
    imageClassName: "object-contain",
    imageBackground: "blush",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-tertiary-fixed flex items-center justify-center text-tertiary group-hover:scale-105 transition-transform mb-3",
    style: {},
    icon: "healing",
  },
  "category-thiet-bi-cho-be": {
    image: babyDeviceImage,
    imageAlt: "Camera theo dõi em bé và máy hâm tiệt trùng bình sữa màu kem hồng",
    imageClassName: "object-contain",
    imageBackground: "peach",
    iconClassName:
      "w-14 h-14 rounded-2xl bg-primary-fixed flex items-center justify-center text-primary group-hover:scale-105 transition-transform mb-3",
    style: {},
    icon: "devices_other",
  },
};

/** Slug lookup also supports API categories whose IDs are database UUIDs. */
export function getCategoryAppearance(id: string, slug: string): CategoryAppearance {
  return categoryAppearance[id] ?? categoryAppearance[`category-${slug}`] ?? {
    icon: "child_friendly",
    iconClassName: "",
    style: {},
    imageBackground: "pink",
  };
}
