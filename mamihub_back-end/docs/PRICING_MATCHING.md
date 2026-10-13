# Generic product matching for Mamihub pricing

Pricing must work across marketplace SALE categories, including unknown makers and products without model numbers. Product eligibility is not a brand/category allowlist. A complete internet price is not guaranteed for every listing: a missing or ambiguous source price remains unusable, and grounded original-price estimates stay LOW confidence.

## Normalization and query

- No hardcoded list of manufacturers or supported product types in the core normalizer/query builder. Declared brand/model fields are retained; maker names are not guessed from the first word of a product title.
- A duplicate brand/model value is not an exact model match. Keep the declared identity phrase and clear the duplicate model. One unambiguous alphanumeric SKU in the title can recover a missing model for any declared maker. Multiple candidate SKUs are not arbitrarily selected.
- Trademark symbols, Unicode, casing, spacing and hyphenated SKU aliases are normalized. Public queries omit email/phone/URL text and never receive seller price/user identity.
- Query description derives from the title and selected category. Marketing text is removed from descriptive context, while explicitly declared maker/model names are preserved even when their words resemble prose. No separate query template per product/category.
- The same metadata normalization applies to the candidate and internal comparison data. Internal SQL also permits duplicate-maker model fields/title SKU aliases for final verified filtering instead of eliminating them prematurely.

## Match versus uncertainty

Explicit conflicting maker/model/SKU, product category, wheel configuration, color, size or comparable unit-based specification is rejected. Attribute omission is different from contradiction: a compatible source with missing optional attributes can remain supplementary evidence, with a reduced matching factor. That factor changes weighted quality/confidence; it is not persisted as a provider-controlled cache field or exposed as a fake accuracy percentage.

Volume/weight/length/memory/electrical units are compared on their corresponding axes. `1.5L` and `1500ml` agree; `1500ml` and `250ml` conflict. Explicit clothing sizes are compared when both sources provide them. A size or specification missing from the source reduces precision rather than restricting which product category is supported.

An accessory can be the requested product. A replacement/part cannot substitute for a complete product, and the full parent item cannot substitute for its accessory. Included accessories (with/kèm/có/đầy đủ/full/bao gồm) do not alone make a complete product an accessory listing. A clearly labelled accessory price can qualify when both the requested and source item are accessories; deposits, installment/rental charges and delivery fees cannot.

## Price and condition remain independent checks

Supporting all categories does not permit guessed market prices. Extraction still requires source evidence and current-price attribution, rejecting unclear ranges/multiple unlabelled amounts, fees and unsupported currencies. NEW and USED stay separate; UNKNOWN is not assumed either, and is not inserted into a used-price median. If the original purchase price, condition and usage provide sufficient grounding, return a LOW baseline; otherwise return INSUFFICIENT_DATA. Listing submission remains independent.

The optional Chilux WooCommerce verifier is a documented **source-format adapter**, not a marketplace matching allowlist. It only verifies that site's already observed exact variant format under strict network limits. Other source-page formats are not claimed supported by that adapter. Missing/blocked/non-price source excerpts cannot be made usable by relaxing product matching.

## Cache, diagnostics and verification

Cache remains normalized market references, not final seller prices. v3 keys preserve model codes, wheel options, sizes and canonical unit specifications. More precise keys are isolated from older generic keys; no global deletion or Prisma migration is required. Existing rows without new calculated fields remain structurally readable. TTLs remain 24h/many, 6h/single, 45m/successful empty, with no empty result written for provider failures.

Local development uses timeout 20s, max 5 results, and MARKET_SEARCH_DEBUG=true. One search per miss, no automatic paid retries. Development candidate logs show redacted source/excerpt, amount roles/currency, matching result and factor, condition, and precise rejection reason; production diagnostic gating remains enforced.

Tests cover ten representative categories: pumps, bottles/feeding, strollers, cots, milk/food, clothing, toys, maternity products, feeding accessories and hygiene items. They include unknown makers, no model, duplicated metadata, wrong models, attributes missing versus conflicting, equivalent units, sizes, proper accessory pricing, parent-product rejection and SMTP/checkout regressions from the shared suite. Automated tests mock paid APIs.

Executed: full npm test **462 passed, 21 opt-in DB tests skipped**; typecheck, Nest build and lint passed with existing unrelated warnings. No additional paid OpenRouter request was run for this change. Backend restarted in actual `start:dev` watch mode; the previous command `nest start dev` had not been reloading code changes. API health returned HTTP 200.

Main files: `src/modules/pricing/external-market.validation.ts`, `openrouter-web-search.validation.ts`, `product-specifications.ts`, `product-matching.spec.ts`, `external-market-cache.service.ts`, `similar-listing.service.ts`, `market-reference.service.ts`, `market-evidence.ts`, `pricing.types.ts`, `vnd-price.ts`; updated regression specs and ignored local environment debug flag.
