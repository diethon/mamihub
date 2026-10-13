export type OpenRouterFailureReason = 'UNAUTHORIZED' | 'INSUFFICIENT_CREDITS' | 'RATE_LIMITED' | 'UPSTREAM_UNAVAILABLE' | 'REQUEST_REJECTED' | 'INVALID_RESPONSE' | 'TRUNCATED_RESPONSE' | 'SEARCH_NOT_EXECUTED' | 'TIMEOUT' | 'NETWORK_ERROR' | 'UNCONFIGURED';

// Only bounded, predefined metadata reaches logs; never upstream bodies/messages/headers.
export class OpenRouterRequestError extends Error {
  constructor(message: string, readonly failureReason: OpenRouterFailureReason, readonly httpStatus?: number) { super(message); }
}
export function openRouterHttpError(label: string, status: number): OpenRouterRequestError {
  const reason: OpenRouterFailureReason = status === 401 || status === 403 ? 'UNAUTHORIZED' : status === 402 ? 'INSUFFICIENT_CREDITS' :
    status === 429 ? 'RATE_LIMITED' : status >= 500 ? 'UPSTREAM_UNAVAILABLE' : 'REQUEST_REJECTED';
  return new OpenRouterRequestError(`${label} HTTP ${status}`, reason, status);
}
export function openRouterFailureMetadata(error: unknown): { failureReason: OpenRouterFailureReason; httpStatus?: number } {
  if (error instanceof OpenRouterRequestError) return { failureReason: error.failureReason, ...(error.httpStatus !== undefined ? { httpStatus: error.httpStatus } : {}) };
  if (error instanceof SyntaxError) return { failureReason: 'INVALID_RESPONSE' };
  if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) return { failureReason: 'TIMEOUT' };
  return { failureReason: 'NETWORK_ERROR' };
}
