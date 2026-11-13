import type { IconName } from "../components/common/Icon";
import type { CategoryAppearance } from "../styles/categoryAppearance";

export interface CategoryCardData extends CategoryAppearance {
  id: string;
  href: string;
  name: string;
  listingCount: string;
  empty?: boolean;
}

export interface ReviewCardData {
  id: string;
  quote: string;
  avatarDescription: string;
  avatar: string;
  avatarAlt: string;
  author: string;
  detail: string;
}

export interface TrustCardData {
  id: string;
  icon: IconName;
  step: string;
  title: string;
  description: string;
}

export interface InspectionCriterionData {
  id: string;
  title: string;
  className: string;
  badge: string;
  description: string;
  icon: IconName;
}

export interface ReviewPresentation {
  avatar: string;
  avatarAlt: string;
  avatarDescription: string;
  detail: string;
}
