import { openRouterHttpError, openRouterFailureMetadata, OpenRouterRequestError } from './openrouter-error.js';

describe('safe OpenRouter failure metadata', () => {
  it.each([[401, 'UNAUTHORIZED'], [402, 'INSUFFICIENT_CREDITS'], [403, 'UNAUTHORIZED'], [429, 'RATE_LIMITED'], [500, 'UPSTREAM_UNAVAILABLE'], [400, 'REQUEST_REJECTED']])('classifies HTTP %s', (status, reason) => {
    expect(openRouterFailureMetadata(openRouterHttpError('Search', Number(status)))).toEqual({ failureReason: reason, httpStatus: status });
  });
  it('never forwards raw exception messages or secrets', () => {
    expect(JSON.stringify(openRouterFailureMetadata(new Error('private key and full product text')))).not.toContain('private');
    expect(openRouterFailureMetadata(new SyntaxError('raw private response'))).toEqual({ failureReason: 'INVALID_RESPONSE' });
    expect(openRouterFailureMetadata(new DOMException('timeout details', 'TimeoutError'))).toEqual({ failureReason: 'TIMEOUT' });
    expect(openRouterFailureMetadata(new OpenRouterRequestError('private body', 'SEARCH_NOT_EXECUTED'))).toEqual({ failureReason: 'SEARCH_NOT_EXECUTED' });
  });
});
