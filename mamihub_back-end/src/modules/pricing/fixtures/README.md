# Market evidence fixtures

These fixtures contain approved, bounded public product facts for regression tests; they are not production references or seed data.

- `chilux-openrouter-live.json`: one actual OpenRouter/Exa request using the configured `qwen/qwen3.6-35b-a3b`, 8 results, one search, captured 2026-10-08. Only redacted `url_citation` fields and nonsecret response-shape metadata are retained. No assistant text/raw envelope is retained.
- `chilux-retail-product.html`: public H1 and two relevant WooCommerce variation records from [Chilux](https://chilux.vn/san-pham/noi-cui-da-nang-6-che-do-chilux-peace-natural/), captured 2026-10-08. The active bare cot is 2,590,000 VND (regular 3,980,000). The generic JSON-LD offer of 2,290,000 is retained solely to verify it cannot override the exact active variant. No whole page, contacts or reviews.
- `retail-and-used-excerpts.json`: bounded public excerpts from [Chợ Tốt IKEA ANTILOP](https://www.chotot.com/mua-ban-do-dung-me-va-be-quan-12-tp-ho-chi-minh/133441168.htm) and [Chiaki Joie Dreamer](https://chiaki.vn/ghe-rung-tre-em-joie-dreamer). These are public search/page excerpts, **not** actual OpenRouter envelopes. IKEA has explicit resale language; Joie lacks condition evidence and must remain UNKNOWN.

Automated tests mock both OpenRouter and source-page transport. Neither live search nor external HTTPS requests run automatically. Synthetic mutations in tests are explicitly failure cases, not captured market facts.
