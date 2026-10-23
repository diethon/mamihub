# External market references

ExternalMarketProvider supports three adapters:
- `tavily`: direct search with a separate free-plan API key; recommended for trying direct retrieval.
- `openrouter_web_search`: demo default, sharing the backend OpenRouter key.
- `http_json`: retained normalized HTTP gateway for an authorized product/search API.

## Configuration (backend only)

```dotenv
AI_PRICING_ENABLED=true
AI_PRICING_MIN_INTERNAL_COMPARABLES=5
EXTERNAL_MARKET_ENABLED=true
EXTERNAL_MARKET_PROVIDER=openrouter_web_search
MARKET_SEARCH_TIMEOUT_MS=15000
MARKET_SEARCH_ENGINE=exa
EXTERNAL_MARKET_MAX_RESULTS=5
MARKET_SEARCH_DEBUG=false
MARKET_SOURCE_VERIFICATION_ENABLED=true
EXTERNAL_MARKET_CACHE_TTL_MINUTES=1440
EXTERNAL_MARKET_SINGLE_CACHE_TTL_MINUTES=360
EXTERNAL_MARKET_NEGATIVE_CACHE_TTL_MINUTES=5
OPENROUTER_API_KEY=
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_MODEL=qwen/qwen3.6-35b-a3b
OPENROUTER_SEARCH_MODEL=
OPENROUTER_REASONING_ENABLED=false
```

Blank SEARCH_MODEL reuses OPENROUTER_MODEL. Search requires tool calling; provider.require_parameters=true prevents silently dropping required parameters. A separate optional search model supports deployments whose pricing model has no tools. Unknown external providers fail configuration validation. Missing key, unsupported tool/model or exhausted credits safely falls back at request time. Web search is billable even with a free model; tests never use OpenRouter credits.

## Flow and cost control

Seller clicks Analyze -> Mamihub comparables -> below threshold or weak/non-independent evidence: PostgreSQL cache -> on miss: configured search provider -> source price extraction -> normalize/validate/match/dedupe/IQR -> cache -> statistics -> baseline -> separate pricing AI -> backend validation.

### Direct search with the Tavily free plan

Set `EXTERNAL_MARKET_PROVIDER=tavily` and `TAVILY_API_KEY` in the backend environment. Obtain a key at https://app.tavily.com; never commit it. At implementation time, the free plan includes 1,000 credits/month without a card; basic search costs one credit/request (https://docs.tavily.com/documentation/api-credits). Provider limits/plans may change. Search uses one basic request with automatic parameter selection, generated answers, raw-content extraction and images disabled. There is no retry or fallback to a paid search provider on quota/auth/network failures. Existing internal data or original-price fallback remain available. AI explanation has its own existing configuration/cost; the search free plan does not make paid AI models free.

The backend directly receives source title/URL/content, independently extracts VND prices, checks identity/accessory/combo/condition, and reuses cache, outlier filtering and baseline rules. Unknown condition never becomes NEW by assumption. One existing approved manufacturer-page verification may recover ambiguous prices, within the overall timeout; arbitrary result URLs are not fetched. Results can still yield no usable prices. AI explanation receives only approved aggregates/reasons after filtering; it does not supply unverified numbers.

After building, run `node test/tavily-pricing-smoke.mjs` for three real sample products. It reads marketplace data, bypasses persistent cache, disables AI explanation, and prints sanitized pricing results. It does not create listings/orders or write cache rows. Exit 2 means missing key; exit 1 means a failed search/connectivity check. A successful search with no usable prices is a valid `INSUFFICIENT_DATA` outcome.

Live check on 2026-10-21 with eight results and Vietnamese-market/language preference: all three searches succeeded in roughly 1.8–3.6 seconds. Chilux Peace Natural and Spectra S1 yielded no usable external comparables; IKEA Antilop used one internal listing and zero external comparables. This verifies connectivity and fallback, not adequate web-price coverage. Ambiguous prices and missing condition information remain blockers; do not advertise guaranteed web valuation. No private keys or live marketplace data are stored in this document.

At/above threshold (default 5), cache and web search are skipped only with strong identity matching and at least two independent internal sources. FREE_EXCHANGE never searches. Internal lookup outage can use the optional external path. When both sources exist, internal weight adapts to count and quality: base 30% for one, 45% for two, 65% for three/four and 80% for five or more. One/two internal rows never receive more than 50% of combined weight. Raw statistics are calculated separately for NEW, USED and UNKNOWN. Actual used comparables are preferred across both sources; retail estimates remain separate when used evidence exists. Retail-only references can be depreciated when seller condition/usage is known, at LOW confidence. UNKNOWN is never assumed new or used and does not enter price calculation. AI receives only market aggregates and approved Vietnamese explanation candidates, never product prose/snippets/HTML/URLs.

The provider POSTs /chat/completions using tools: [{type: 'openrouter:web_search', parameters: {...}}]. It defaults to OpenRouter's Exa fast engine (no separate Exa key/integration), top-level max_tool_calls=1, max_uses=1, max_results=max_total_results=configured limit (default 5, at most 8), context low, and max_characters=1500 per result. Explicit EXTERNAL_MARKET_MAX_RESULTS=8 is honored for development comparisons; one request never automatically repeats a query. MARKET_SEARCH_ENGINE can select exa, parallel, perplexity or firecrawl; native/auto are excluded because they do not consistently enforce the result limits. MARKET_SEARCH_TIMEOUT_MS defaults to 15000 (100–20000 ms), falling back to the legacy EXTERNAL_MARKET_TIMEOUT_MS when omitted. An existing explicit 8000 value remains effective unless overridden. Response must confirm one search in usage.server_tool_use_details.web_search_requests (current Chat Completions), or legacy usage.server_tool_use.web_search_requests; conflicting counters are rejected. Source annotations are processed independently of assistant prose, including when that prose is truncated. [OpenRouter server tool docs](https://openrouter.ai/docs/guides/features/server-tools/web-search).

Reasoning defaults off for search and pricing, preserving the small output budget for visible output. Qwen can otherwise consume the budget thinking and return finish_reason=length with null content. OPENROUTER_REASONING_ENABLED=true opts into low reasoning; mandatory reasoning models may require a larger budget in future. Pricing truncation logs TRUNCATED_RESPONSE and falls back; never parse thinking text as prices or relax output/baseline validation. [OpenRouter reasoning budget documentation](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens).

Query prioritizes declared brand/model or one unambiguous SKU, with descriptive context derived from the title/category, preserving variants and removing marketing phrases outside declared identity. There is no maker/product-type allowlist and no guessed first-word maker. Duplicate maker/model values clear the false model; the same normalization applies to candidate and internal metadata. Without brand/model, use the public title and category at lower match precision. URLs, emails and Vietnamese phone numbers are stripped. Search receives no sellerPrice, originalPrice, usage, defects or user identity. Only one query is requested; low yield does not trigger another search. Backend extracts prices only from url_citation source content, ignoring assistant prose. Missing source evidence remains rejected. See [generic matching rules](PRICING_MATCHING.md).

Examples such as Zaracos, Umoo and unknown makers use the same generic rules. A duplicated multiword identity is retained as declared context, without pretending its first word is a known maker and the remainder an exact model. SKUs such as UM-0506 can be recovered from a declared maker's title, and explicit codes such as Coron 4606 are retained in matching/cache. No model is invented from web results. Attribute omission reduces evidence quality; explicit contradictory attributes remain rejected. Generic cache keys also preserve clothing sizes and canonical volume/weight specifications.

## Reference validation

Accept explicit VND amounts, including 1.290.000đ, 1,290,000 VND, 1 290 000 VNĐ, 1,29 triệu, 1.29 triệu đồng and 1 triệu 290 nghìn. Also recognize grouped amounts without a currency suffix when an immediate Vietnamese price label supplies context, e.g. `Giá bán: 4.500.000`, plus source HTML currency entities and `^{đ}` presentation. A standalone unmarked number remains rejected. Current/sale prices are selected only when immediate source labels identify them and every other amount is clearly an old price or auxiliary charge. Reject unlabelled multiple amounts, ranges (including bare grouped ranges), starting/installment-only prices, other currencies and invalid values. Do not connect price labels across Exa's omitted-text markers; an unrelated excerpt without prices does not invalidate a clear price in another excerpt. Assistant-written prices never qualify.

Generic SEO titles may omit the model. A source Markdown H1 can establish product identity only when both the source URL path and the combined original title/H1 corroborate the requested brand/model and variants. Conflicting model/variant titles cannot be repaired by a convenient heading. No assistant-written title or price is used.

### Bounded official retail verification

When enabled, a matching but price-rejected Chilux cot source can be verified against the public first-party catalog. This is a narrow decoder for the observed WooCommerce variation format: only HTTPS `chilux.vn`/`www.chilux.vn` `/san-pham/` URLs, exact brand/model in URL and page H1, no credentials/ports/query/fragments, no accessory/mattress/quây/combo requests. It requires exactly one in-stock bare-cot (`noi`, `khong-chon-quay`) variant, integer source-owned current/regular prices and corroborating displayed VND current price. Generic JSON-LD, arbitrary lowest range endpoints and bundle prices cannot override the exact active variation. This documented first-party catalog reference is NEW, never USED.

At most **one** public page per cache miss, with a separate 2500ms deadline within the original request deadline and a 384KiB stream limit. Stop after product evidence, before reviews/footer. Resolve only public IPv4 and pin the checked address for HTTPS/TLS; reject unsafe/reserved DNS answers, redirects, non-HTML/error/challenge responses. No cookies, secrets, login, CAPTCHA/paywall bypass, additional search API or paid search. Failure preserves rejection. `MARKET_SOURCE_VERIFICATION_ENABLED=false` disables this optional step. Other merchants remain snippet-only until a verified format justifies an adapter.

Require existing brand/model or title-overlap matching. Reject unexpected accessories (tray, cover, replacement, spare part, adapter, cushion and Vietnamese equivalents), except actual accessory searches or explicit with/kèm bundles. Reject unrelated models, giveaway and zero-price rows. Keep explicit NEW/LIKE_NEW/GOOD/USED (FAIR maps to USED) metadata; mixed/unknown descriptions remain UNKNOWN. Wrong explicit brand/category/model, variant/specification and single-product vs combo conflicts are rejected. Deposits, installment-only and shipping-fee amounts do not qualify as product prices. Explicit discounted selling amounts can qualify; percentages alone never do. These are conservative heuristics.

Validate HTTP(S) URLs without credentials, strip tracking/fragments, dedupe canonical URL and merchant+product identity+price even across different paths. Accepted brand/model matches are retained as brand/model metadata. IQR 1.5 fences apply within each raw condition bucket with at least 5 samples before cache; target-adjusted prices are filtered separately before statistics. Cached prices always remain seller-independent. Accepted normalized references, including source URLs/capture dates, enter pricing and persistent cache.

## External Market Cache

ExternalMarketCache stores JSONB in the existing PostgreSQL/Supabase database. Migration 202610070001_external_market_cache adds unique(cacheKey, provider), expiry index and backend-only RLS; this provider needs no new schema/migration. Apply existing migration with npm run prisma:migrate.

Version v3 keys normalize case/whitespace/accents/punctuation: brand+model+category ID plus variant/specification tokens, brand+title+category ID, or title+category ID. Older v1/v2 entries are not reused after parser/matching changes; no schema migration or deletion is needed. No seller-specific fields or user identity. Providers have separate namespaces. Changing an AI model within one provider intentionally reuses valid market references.

Numeric codes immediately following the declared model in the title (e.g. `Coron 4606` with model field `Coron`) now participate in matching and add `code:4606` to the variant key. A different or missing requested code cannot match. Unrelated years, quantities and unit-based specifications are not interpreted as a code merely because they contain digits. Generic old keys remain separate; no rows are globally deleted or rewritten.

Valid, structure-checked JSON and expiresAt > now skip search. Hits do not extend TTL or fetch source URLs. Missing/expired/invalid entries search then upsert. Two or more valid references use 1440 minutes (24h), one uses 360 minutes (6h), successful empty/fully rejected searches, product-only matches and UNKNOWN-only prices are capped at 5 minutes. Existing weak records with a longer expiry also age out after 5 minutes using updatedAt. Known-condition prices retain the configured single/multiple-reference TTLs. TIMEOUT, RATE_LIMITED (429), NETWORK_ERROR, UPSTREAM_UNAVAILABLE (5xx) and other provider failures never write an empty market cache. Concurrent writes are safe, with one retry update on a unique-key collision; simultaneous misses may both search. No RAM/Redis cache, background refresh, scheduler or stale-while-revalidate.

JSON stores title, positive VND price, source, capturedAt and optional URL/brand/model/condition/usage/defects/original retail price of the reference. Never raw HTML/search responses, prompts, secrets, private data or final seller-specific AI prices. Every seller gets a fresh baseline and analysis from their own context.

## Fallback, UI and logs

Timeout, 401/429/5xx, malformed JSON/envelope, absent snippets, unavailable tool/model and database errors are best-effort. Failed search never overwrites or serves expired cache. Use internal/original-price baseline; with zero or one comparable skip pricing AI and return BASELINE/LOW. Original-price-only estimates require condition/usage information (NEW items do not need usage). Without sufficient grounded inputs return INSUFFICIENT_DATA. Listing submission is independent; applying price requires a seller click.

Frontend shows internal/external source counts and distinguishes original-price-only estimates. POST /api/products/pricing-suggestion accepts optional Accept: application/x-ndjson to stream progress events (MARKET_SEARCH only after a cache miss, then ANALYSIS) and the final result. Auth/DTO validation is unchanged; ordinary clients still receive the original JSON response. Stream events have type=progress/stage, type=result/result, or a sanitized type=error/message. The frontend reuses the existing authenticated API client and token refresh. No cache keys/TTL or raw URLs in frontend responses.

Logs include provider/model, searchEngine, safe searchQuery, timeoutMs, hit/miss/expired, search triggered, searchLatencyMs/extractionLatencyMs/validationLatencyMs/sourceVerificationLatencyMs/cacheLatencyMs/aiPricingLatencyMs/totalRequestLatencyMs across the relevant logs, received/accepted/rejected counts and rejectionReasons, outlier count and source counts. `negativeCacheHit` and `marketDataAvailable` distinguish a successful empty search cache from usable price evidence. Rejections distinguish NO_PRICE, AMBIGUOUS_PRICE, WRONG_MODEL/WRONG_PRODUCT, ACCESSORY, COMBO, DUPLICATE, UNSUPPORTED_CURRENCY and INVALID_SNIPPET; OUTLIER counts appear in the market-service log. No credentials, full response or private seller context.

Only `NODE_ENV=development` with `MARKET_SEARCH_DEBUG=true` enables bounded candidate diagnostics: redacted URL (no query/fragment/credentials), product/source title, shortened product excerpt (contact/email/phone/key/embedded links redacted), detected amount/currency/role, matching basis, NEW/USED/UNKNOWN classification and detailed rejection/verification codes. Production cannot enable these diagnostics. Price details distinguish missing amount, unsupported format, missing currency, old-only, range, multiple unlabelled prices and disconnected excerpts. Raw provider envelopes, assistant prose and source HTML are never logged.

Pricing responses add optional marketSearchAttempted, marketSearchSuccess, marketSearchFailureReason and pricingMethod (INTERNAL_MARKET/EXTERNAL_MARKET/MIXED_MARKET/RULE_FALLBACK), preserving existing marketSources counts and AI/BASELINE source. Cached valid search data means success=true, attempted=false. These fields also appear on INSUFFICIENT_DATA responses. No comparables -> LOW confidence and “KHOẢNG GIÁ ƯỚC TÍNH”; any real comparable -> “KHOẢNG GIÁ THAM KHẢO”. Timeout messages are plain Vietnamese with no provider names. Existing evidence-based confidence remains conservative, especially for external-only data; model prose cannot raise it.

Failed OpenRouter requests also log a predefined failureReason and HTTP status: UNAUTHORIZED (401/403), INSUFFICIENT_CREDITS (402), RATE_LIMITED (429), UPSTREAM_UNAVAILABLE (5xx), REQUEST_REJECTED, INVALID_RESPONSE, SEARCH_NOT_EXECUTED, TIMEOUT or NETWORK_ERROR. A failed search is not a successful empty search: it is never cached, so subsequent attempts can show cacheMiss again. Key validation success does not prove available credits or a healthy free-model provider. Restarting Nest cannot resolve upstream quota or billing limits.

`searchPhase` identifies REQUESTING, RESPONSE_RECEIVED, READING_RESPONSE, PARSING_SOURCES, VERIFYING_SOURCE or COMPLETE. Separate `upstreamResponseLatencyMs` and `responseReadLatencyMs` distinguish waiting for response headers from reading the response body; neither isolates Exa latency from OpenRouter/model generation. TIMEOUT with zero extracted candidates means no usable result was received before the deadline, not proof the product does not exist. The market-service log now reports `cacheWriteAttempted`, `cacheWriteSucceeded` and `ttlMinutes=null` when no cache was hit/written, avoiding the previous misleading configured 45-minute TTL on provider failures. Deadline remains 15 seconds and no automatic retry was added.

The local development configuration has subsequently been adjusted to `MARKET_SEARCH_TIMEOUT_MS=20000`, `EXTERNAL_MARKET_TIMEOUT_MS=20000` and `EXTERNAL_MARKET_MAX_RESULTS=5` at the user's request; defaults in source remain unchanged. The reported Zaracos request completed in 9121ms, with one accepted source but no usable comparable. Read-only inspection of the exact cache key confirmed the accepted price was 4,785,000 VND for a stroller/car-seat set, condition UNKNOWN. It was not reclassified or used as a standalone used-stroller price. There was no timeout in that request.

Pricing logs now use `pricingStatus=AVAILABLE/INSUFFICIENT_DATA` and `success` for the actual pricing result; `aiAttempted`, `aiSuccess` and `aiFailureReason` describe optional AI execution independently. A usable LOW baseline is a successful result even when no AI request occurs. The market-service log separately counts NEW, USED and UNKNOWN references. An UNKNOWN-only completed search can remain INSUFFICIENT_DATA when original-price/context inputs are insufficient, without any TIMEOUT failure reason. Vietnamese explanations identify unknown source condition or missing usage for retail depreciation, and the frontend renders only the approved diagnostic sentences. This applies across categories and does not bypass product, package, price or condition verification.

Follow-up files: backend `pricing-suggestion.service.ts`, `pricing-explanation.ts`, `market-reference.service.ts`, `external-market.validation.ts`, `external-market-cache.service.ts`, `pricing-improvements.spec.ts`; frontend `src/lib/pricingText.ts`, `src/pages/CreateListing/sections/PricingSuggestionCard.tsx`, `tests/pricing.spec.ts`. Verified 336 backend/config tests passed (5 opt-in DB tests skipped), backend typecheck/build/lint, frontend build/typecheck and targeted ESLint. Four mocked Playwright tests passed for unknown-condition messaging, insufficient data, real timeout wording and listing submission despite AI outage. Backend API returned HTTP 200 after changes. No additional paid search or cache mutation was performed during this follow-up.

## http_json gateway contract

Set EXTERNAL_MARKET_PROVIDER=http_json, EXTERNAL_MARKET_BASE_URL and optional EXTERNAL_MARKET_API_KEY (Bearer). Production requires HTTPS. Gateway accepts POST <BASE_URL>/search with query/title/brand/model/category/currency=VND/maxResults.

```json
{"items":[{"title":"Ghế ăn IKEA ANTILOP","price":420000,"currency":"VND","source":"Authorized API","sourceUrl":"https://market.example/product","condition":"USED","capturedAt":"2026-10-07T00:00:00.000Z"}]}
```

Required fields: title, positive integer price <=1 billion VND, currency=VND, source. Optional brand/model/originalPrice/sourceUrl/condition/usage enums/boolean hasDefects/capturedAt. Missing date uses retrieval time. No commercial website is assumed to support this gateway contract.

Tests mock all external search/pricing network calls. PRICING_TEST_DATABASE_URL opt-in tests use a uniquely named isolated schema for real migration/Prisma persistence and concurrent writes. Live upstream/account verification is separate; no paid request runs automatically.

## Regression evidence (2026-10-08)

Exactly one paid smoke request with the configured `qwen/qwen3.6-35b-a3b`, Exa and 8 results took 8704ms and confirmed `web_search_requests=1`. Actual price evidence is in `message.annotations[].url_citation.content`; citation fields were URL/title/start_index/end_index/content, without a structured price. Assistant content is irrelevant. The first five source excerpts reproduce **3 AMBIGUOUS_PRICE + 2 NO_PRICE**, accepted 0. All eight snippet-only excerpts still accept 0 (5 ambiguous, 2 no price, 1 wrong model). The hard cap of 5 ignored the existing configured 8, but raising the cap alone does not fix this capture.

The manufacturer excerpt is an actual variant price range; BiBiOne has two unlabelled amounts; a generic manufacturer promotion lacks the Natural model. These stay rejected. Source verification resolves the exact bare-cot active price **2,590,000 VND**, regular **3,980,000**, despite a generic stale JSON-LD offer **2,290,000** and bundle ranges. Recorded-search replay plus one live public-page verification accepted 1 NEW reference (verification 186ms), without a second paid search. Both 5 and 8 recorded candidates accept this one reference under mocked verification tests. One point remains LOW confidence and skips optional pricing AI.

The old 8-results/1-accepted response and its URL were not retained, and this pricing module has no tracked prior revision in this workspace. Therefore the historical accepted URL/price cannot be proven or assumed equivalent to today's result. Current causes are demonstrated by saved source evidence, not reconstructed model guesses. Short, redacted fixture provenance is documented in `src/modules/pricing/fixtures/README.md`.

The normalized cache schema/key version stays v3: these changes add no incompatible JSON fields; verified references use existing NEW/price/originalPrice fields. Existing valid entries remain readable. Weak-evidence TTL is now capped at 5 minutes. A scoped live DB inspection found no current v3 Chilux Peace Natural entry; no cache rows were expired or deleted. The manual script below only inspects this product and can conditionally expire one exact active empty key, preserving concurrent positive updates and all other products.

Name-only inferred-code matching adds `|identity:code-title-v1` to those title cache keys. This avoids reusing empty searches made before code/type matching was supported; existing brand/model keys and cache JSON remain unchanged. No existing cache rows are deleted.

Direct providers that support product discovery also append `|products:v1`, so old empty price-only caches cannot hide found pages. Cache JSON can contain `{version:1,references:[...],matchedProducts:[...]}`; legacy reference arrays remain readable. Both collections are validated separately on read/write. Product-only entries last at most 5 minutes (bounded by the configured negative TTL). A product-only cache hit is not an empty search, but still contributes zero price comparables. No-price matches never enter baseline prices or AI price aggregates. The backend logs matched-product and accepted-price counts separately, with bounded rejection reasons and no raw source content.

```powershell
# Recorded replay, no paid search; optional one public source request.
npx tsx test/pricing-market-replay.mts
npx tsx test/pricing-market-replay.mts --verify-live-source
# Product-only DB inspection; optional exact active negative entry expiration.
npx tsx test/pricing-market-cache-debug.mts
npx tsx test/pricing-market-cache-debug.mts --invalidate-empty --cache-key "v3|brand-model|chilux|peace natural|CATEGORY_ID"
# Explicit manual live smoke only; billable, never run in automated tests.
npx tsx test/pricing-market-smoke.mts --live
```

### Files and verification for this regression

- Query/result-limit and configuration: `src/modules/pricing/external-market.config.ts`, `src/config/env.validation.ts`, `.env.example`. The existing short query is retained; explicit limits now work without multiple searches.
- Source parsing/matching and diagnostics: `src/modules/pricing/vnd-price.ts`, `openrouter-web-search.validation.ts`, `market-search-diagnostics.ts`.
- Provider and bounded official evidence: `src/modules/pricing/openrouter-web-search-market.provider.ts`, `official-retail-verification.ts`.
- Cache/usable-data diagnostics: `src/modules/pricing/external-market-cache.service.ts`, `market-reference.service.ts`. No Prisma model/migration or public API contract change for this regression.
- Tests: `src/config/env.validation.spec.ts`, `src/modules/pricing/openrouter-web-search-market.spec.ts`, `external-search-regression.spec.ts`, `official-retail-verification.spec.ts`, plus bounded real fixtures in `fixtures/`.
- Manual tools: `test/pricing-market-smoke.mts`, `pricing-market-replay.mts`, `pricing-market-cache-debug.mts`; documentation: this file and fixture README.

Executed: `npx vitest run src/modules/pricing src/config/env.validation.spec.ts --reporter=dot` (**328 passed, 5 skipped**); `npx tsc --noEmit`; `npm run build`; `npm run lint` (no errors, existing warnings outside these pricing changes); product-scoped live cache inspection. The five opt-in PostgreSQL tests were skipped because PRICING_TEST_DATABASE_URL is not configured. Mock tests cover positive/negative hits, expiry refresh, single-reference LOW fallback, no-source INSUFFICIENT_DATA, API timeout/429, unsupported response shape, exact model/accessory/variant rejection, privacy gates and network limits. Only the explicit smoke called paid OpenRouter; replay source verification used public HTTPS, not another search. No fresh paid end-to-end pricing request was run after the fix.

Explicit user refresh: POST accepts optional boolean refreshMarket. When true, the backend bypasses the market-cache read, fetches new references even with enough internal evidence, and saves the new result only after a successful search. A failed refresh does not overwrite the existing cache. The existing authenticated 10-requests/minute/IP limit applies. Both first analysis and reanalysis in the UI send refreshMarket=true; typing never starts a request, and automatic mutation retries remain disabled. Clients omitting the flag can still use cache. A fresh search may still lack an unambiguous price; refreshing does not invent one.
