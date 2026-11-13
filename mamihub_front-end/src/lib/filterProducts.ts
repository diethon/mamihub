import type { Product, ProductCondition, User } from "../types";

// Divisible by 2, 3 and 4 so every responsive grid ends on a full row.
export const EXPLORE_PAGE_SIZE = 12;
export interface ListingFilters {
  categories: string[];
  conditions: ProductCondition[];
  min: number;
  max: number;
  location: string;
  near: boolean;
  rating: number;
  verified: boolean;
  sanitized: boolean;
  freeship: boolean;
  delivery: string[];
}
export const emptyFilters: ListingFilters = {
  categories: [],
  conditions: [],
  min: 0,
  max: 2500000,
  location: "",
  near: false,
  rating: 0,
  verified: false,
  sanitized: false,
  freeship: false,
  delivery: [],
};
export function normalizeSearch(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}
export function filtersFromParams(params: URLSearchParams): ListingFilters {
  const conditions = (params.get("condition") ?? "")
    .split(",")
    .filter((value): value is ProductCondition =>
      ["NEW", "LIKE_NEW", "GOOD", "USED"].includes(value),
    );
  const number = (key: string, fallback: number) => {
    const value = Number(params.get(key) ?? fallback);
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  };
  return {
    ...emptyFilters,
    categories: (params.get("category") ?? "")
      .split(",")
      .filter(Boolean)
      .map((id) => id),
    conditions,
    min: number("min", 0),
    max: number("max", 2500000),
    location: params.get("location") ?? "",
    near: params.get("near") === "1",
    rating: number("rating", 0),
    verified: params.get("verified") === "1",
    sanitized: params.get("sanitized") === "1",
    freeship: params.get("freeship") === "1",
    delivery: (params.get("delivery") ?? "").split(",").filter(Boolean),
  };
}
export interface ListingCapabilities {
  verified: boolean;
  sanitized: boolean;
  freeship: boolean;
  delivery: string[];
}
export function filterProducts(
  products: Product[],
  users: User[],
  query: string,
  filters: ListingFilters,
  sort: string,
  capabilities: Record<string, ListingCapabilities> = {},
) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const result = products.filter((product) => {
    const capability = capabilities[product.id];
    return (
      product.status === "ACTIVE" &&
      terms.every((term) =>
        normalizeSearch(
          product.name + " " + (product.description ?? ""),
        ).includes(term),
      ) &&
      (!filters.categories.length ||
        filters.categories.includes(product.categoryId)) &&
      (!filters.conditions.length ||
        filters.conditions.includes(product.condition)) &&
      product.price >= filters.min &&
      product.price <= filters.max &&
      (!filters.location ||
        normalizeSearch(product.location).includes(
          normalizeSearch(filters.location),
        )) &&
      (!filters.near || (product.distanceKm ?? Infinity) < 5) &&
      (users.find((user) => user.id === product.sellerId)?.rating ?? 0) >=
        filters.rating &&
      (!filters.verified || capability?.verified) &&
      (!filters.sanitized || capability?.sanitized) &&
      (!filters.freeship || capability?.freeship) &&
      filters.delivery.every((method) => capability?.delivery.includes(method))
    );
  });
  if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
  if (sort === "newest")
    result.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  if (sort === "popular")
    result.sort(
      (a, b) =>
        (users.find((user) => user.id === b.sellerId)?.rating ?? 0) -
        (users.find((user) => user.id === a.sellerId)?.rating ?? 0),
    );
  return result;
}
