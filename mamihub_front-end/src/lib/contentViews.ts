import type { Category } from "../types/category";
import type { Review } from "../types/review";
import type { User } from "../types/user";
import type {
  CategoryCardData,
  ReviewCardData,
  ReviewPresentation,
} from "../types/content";
import type { CategoryAppearance } from "../styles/categoryAppearance";

export function toCategoryCard(
  category: Category,
  appearance: CategoryAppearance,
): CategoryCardData {
  const count =
    category.listingCount >= 1000
      ? `${(category.listingCount / 1000).toFixed(1)}K`
      : String(category.listingCount);
  return {
    id: category.id,
    name: category.name,
    href: `/products?category=${category.slug}`,
    listingCount: `${count} tin đăng`,
    ...appearance,
  };
}

export function toReviewCard(
  review: Review,
  author: User,
  presentation: ReviewPresentation,
): ReviewCardData {
  return {
    id: review.id,
    quote: review.content,
    author: author.name,
    ...presentation,
  };
}
