import { readFile } from 'node:fs/promises';
import { loadEnvFile } from 'node:process';
import { ConfigService } from '@nestjs/config';
import { OpenRouterWebSearchMarketProvider } from '../src/modules/pricing/openrouter-web-search-market.provider.js';
import { buildMarketSearchQuery } from '../src/modules/pricing/external-market.validation.js';
import { isRecord } from '../src/modules/pricing/openrouter-web-search.validation.js';

// Replay recorded source annotations: never call OpenRouter or modify database state.
// --verify-live-source permits at most one HTTPS lookup on the approved public product page.
loadEnvFile('.env');
const raw: unknown = JSON.parse(
  await readFile(
    new URL(
      '../src/modules/pricing/fixtures/chilux-openrouter-live.json',
      import.meta.url,
    ),
    'utf8',
  ),
);
if (!isRecord(raw) || !Array.isArray(raw.annotations))
  throw new Error('Invalid redacted source fixture.');
const maxResults = Number(
  process.argv
    .find((value) => value.startsWith('--max-results='))
    ?.split('=')[1] ?? 8,
);
if (![5, 8].includes(maxResults))
  throw new Error('Replay result limit must be 5 or 8.');
const config = new ConfigService({
  ...process.env,
  NODE_ENV: 'development',
  MARKET_SEARCH_DEBUG: true,
  EXTERNAL_MARKET_ENABLED: true,
  MARKET_SOURCE_VERIFICATION_ENABLED: process.argv.includes(
    '--verify-live-source',
  ),
  EXTERNAL_MARKET_MAX_RESULTS: maxResults,
});
globalThis.fetch = async (input) => {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
  if (!url.endsWith('/chat/completions'))
    throw new Error('Replay prohibits external fetch');
  return new Response(
    JSON.stringify({
      choices: [{ message: { annotations: raw.annotations } }],
      usage: { server_tool_use_details: { web_search_requests: 1 } },
    }),
  );
};
const provider = new OpenRouterWebSearchMarketProvider(config);
const query = buildMarketSearchQuery(
  {
    name: 'Nôi cũi đa năng 6 chế độ Chilux Peace Natural',
    brand: 'Chilux',
    model: 'Peace Natural',
  },
  'Thiết bị cho bé',
);
console.log(
  JSON.stringify(
    {
      mode: 'recorded-search-replay',
      paidSearches: 0,
      references: await provider.findComparableProducts(query),
    },
    null,
    2,
  ),
);
