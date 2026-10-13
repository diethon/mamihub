import { loadEnvFile } from 'node:process';
import { mkdir, writeFile } from 'node:fs/promises';
import { ConfigService } from '@nestjs/config';
import { pricingConfig } from '../src/modules/pricing/pricing.config.js';
import { MARKET_SEARCH_SYSTEM_PROMPT } from '../src/modules/pricing/openrouter-web-search-market.provider.js';
import { buildMarketSearchQuery } from '../src/modules/pricing/external-market.validation.js';
import {
  buildWebMarketQuery,
  isRecord,
  referencesFromSearchAnnotations,
  WEB_SEARCH_POLICY,
} from '../src/modules/pricing/openrouter-web-search.validation.js';
import {
  safeMarketExcerpt,
  safeMarketSourceUrl,
} from '../src/modules/pricing/market-search-diagnostics.js';

// Manual, one-request smoke only. Automated tests never import/execute this file.
if (!process.argv.includes('--live'))
  throw new Error(
    'Explicit --live is required: OpenRouter web search is billable.',
  );
loadEnvFile('.env');
const config = new ConfigService(process.env);
const settings = pricingConfig(config);
const model =
  config.get<string>('OPENROUTER_SEARCH_MODEL', '').trim() || settings.model;
const base = new URL(settings.baseUrl);
if (
  !settings.apiKey ||
  !model ||
  base.protocol !== 'https:' ||
  base.username ||
  base.password
)
  throw new Error('Valid backend OpenRouter configuration required.');
const query = buildMarketSearchQuery(
  {
    name: 'Nôi cũi đa năng 6 chế độ Chilux Peace Natural',
    brand: 'Chilux',
    model: 'Peace Natural',
  },
  'Thiết bị cho bé',
);
const maxResults = Number(
  process.argv
    .find((value) => value.startsWith('--max-results='))
    ?.split('=')[1] ?? 8,
);
if (![5, 8].includes(maxResults))
  throw new Error('Smoke result limit must be 5 or 8.');
const started = Date.now();
try {
  const response = await fetch(`${settings.baseUrl}/chat/completions`, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(
      Number(config.get('MARKET_SEARCH_TIMEOUT_MS', 15000)),
    ),
    headers: {
      Authorization: `Bearer ${settings.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: WEB_SEARCH_POLICY.temperature,
      max_tokens: WEB_SEARCH_POLICY.maxTokens,
      max_tool_calls: 1,
      reasoning: {
        enabled: settings.reasoningEnabled,
        ...(settings.reasoningEnabled ? { effort: 'low' } : {}),
      },
      provider: { require_parameters: true },
      tools: [
        {
          type: 'openrouter:web_search',
          parameters: {
            engine: 'exa',
            mode: 'fast',
            max_results: maxResults,
            max_total_results: maxResults,
            max_uses: 1,
            search_context_size: 'low',
            max_characters: WEB_SEARCH_POLICY.maxCharacters,
          },
        },
      ],
      messages: [
        { role: 'system', content: MARKET_SEARCH_SYSTEM_PROMPT },
        {
          role: 'user',
          content: JSON.stringify({ query: buildWebMarketQuery(query) }),
        },
      ],
    }),
  });
  if (!response.ok) throw new Error(`OpenRouter HTTP ${response.status}`);
  const envelope: unknown = await response.json();
  if (!isRecord(envelope) || !Array.isArray(envelope.choices))
    throw new Error('Invalid envelope');
  const choice: unknown = envelope.choices[0];
  if (!isRecord(choice) || !isRecord(choice.message))
    throw new Error('Invalid choice');
  const message = choice.message;
  const annotations = Array.isArray(message.annotations)
    ? message.annotations
    : [];
  const sources = annotations.flatMap((annotation: unknown) => {
    if (
      !isRecord(annotation) ||
      annotation.type !== 'url_citation' ||
      !isRecord(annotation.url_citation)
    )
      return [];
    const citation = annotation.url_citation;
    return [
      {
        type: 'url_citation',
        url_citation: {
          title:
            typeof citation.title === 'string'
              ? safeMarketExcerpt(citation.title, 200)
              : '',
          url:
            typeof citation.url === 'string'
              ? (safeMarketSourceUrl(citation.url) ?? '')
              : '',
          content:
            typeof citation.content === 'string'
              ? safeMarketExcerpt(citation.content, 1500)
              : '',
        },
      },
    ];
  });
  const usage = isRecord(envelope.usage) ? envelope.usage : {};
  const details = isRecord(usage.server_tool_use_details)
    ? usage.server_tool_use_details
    : isRecord(usage.server_tool_use)
      ? usage.server_tool_use
      : {};
  const fixture = {
    provenance: {
      kind: 'live-openrouter-source-annotations',
      capturedAt: new Date().toISOString(),
      model,
      engine: 'exa',
      query: buildWebMarketQuery(query),
      requestedMaxResults: maxResults,
      searchRequests: details.web_search_requests,
      latencyMs: Date.now() - started,
      messageFields: Object.keys(message),
      citationFields: annotations
        .filter(isRecord)
        .flatMap((item) =>
          isRecord(item.url_citation) ? [Object.keys(item.url_citation)] : [],
        ),
      note: 'Only redacted source annotations are retained. Assistant content and raw envelope are discarded.',
    },
    annotations: sources,
  };
  await mkdir('.temp', { recursive: true });
  await writeFile(
    '.temp/chilux-market-smoke.json',
    JSON.stringify(fixture, null, 2),
  );
  console.log(
    JSON.stringify(
      {
        ...fixture.provenance,
        firstFive: referencesFromSearchAnnotations(sources, query, 5),
        allResults: referencesFromSearchAnnotations(sources, query, maxResults),
        sources,
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(
    JSON.stringify({
      success: false,
      latencyMs: Date.now() - started,
      reason:
        error instanceof DOMException
          ? error.name
          : error instanceof Error
            ? error.message
            : 'Unknown error',
      requestsAttempted: 1,
    }),
  );
  process.exitCode = 1;
}
