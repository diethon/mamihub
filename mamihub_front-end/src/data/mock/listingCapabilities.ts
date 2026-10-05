import { mockProducts } from "./products";
import { mockCardPresentation } from "./feeds";
import type { ListingCapabilities } from "../../lib/filterProducts";

// Development flags for the trust/delivery controls already present in Stitch.
export const mockListingCapabilities: Record<string, ListingCapabilities> =
  Object.fromEntries(
    mockProducts.map((product) => [
      product.id,
      {
        verified: Boolean(mockCardPresentation[product.id]?.verification),
        sanitized:
          product.condition === "NEW" || product.condition === "LIKE_NEW",
        freeship: product.listingType === "SALE",
        delivery: [
          "INSPECTION",
          "PICKUP",
          ...((product.distanceKm ?? Infinity) < 5 ? ["EXPRESS"] : []),
        ],
      } satisfies ListingCapabilities,
    ]),
  );
