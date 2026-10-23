import type { Page, TestInfo } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

declare global { interface Window { __authTriageRecord: (metadata: Record<string, string | number | boolean>) => Promise<void> } }

/** Test-only allowlisted metadata. Never capture bodies, headers, tokens or input values. */
export async function authNavigationDiagnostics(page: Page, info: TestInfo) {
  const captured: object[] = [];
  const allowed = new Set(['sequence', 'at', 'event', 'pathname', 'hasReturnTo', 'sessionPresent', 'method', 'path', 'status', 'settingsMounted', 'loginMounted']);
  await page.exposeFunction('__authTriageRecord', (metadata: Record<string, string | number | boolean>) => {
    const safe = Object.fromEntries(Object.entries(metadata).filter(([key, value]) => allowed.has(key) && ['string', 'number', 'boolean'].includes(typeof value)));
    captured.push(safe);
  });
  await page.addInitScript(() => {
    const events: object[] = [];
    let sequence = 0;
    const record = (event: string, extra: Record<string, string | number | boolean> = {}) => {
      const metadata = { sequence: ++sequence, at: performance.timeOrigin + performance.now(), event,
        pathname: location.pathname, hasReturnTo: new URLSearchParams(location.search).has('returnTo'),
        sessionPresent: Boolean(sessionStorage.getItem('mamihub-session')), ...extra };
      events.push(metadata); void window.__authTriageRecord(metadata);
    };
    Object.defineProperty(window, '__authNavigationMetadata', { value: events });
    for (const method of ['pushState', 'replaceState'] as const) {
      const original = history[method].bind(history);
      history[method] = (...args: Parameters<History[typeof method]>) => {
        original(...args); record(method);
      };
    }
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function (key: string) {
      remove.call(this, key);
      if (this === sessionStorage && key === 'mamihub-session') record('session-removed');
    };
    window.addEventListener('mamihub-session', () => record('session-boundary'));
    window.addEventListener('mamihub-session-rotated', () => record('session-rotation'));
    document.addEventListener('submit', event => {
      if (event.target instanceof HTMLFormElement && event.target.querySelector('[name="currentPassword"]')) record('password-submit');
    }, true);
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (...args: Parameters<typeof fetch>) => {
      const resource = args[0];
      const url = new URL(resource instanceof Request ? resource.url : String(resource), location.href);
      const observed = url.origin === 'http://127.0.0.1:3100' && ['/api/auth/change-password', '/api/auth/refresh', '/api/users/me'].includes(url.pathname);
      const method = args[1]?.method ?? (resource instanceof Request ? resource.method : 'GET');
      if (observed) record('http-start', { method, path: url.pathname });
      try {
        const response = await originalFetch(...args);
        if (observed) {
          record('http-response', { method, path: url.pathname, status: response.status });
          const json = response.json.bind(response);
          response.json = async () => { const body: unknown = await json(); record('http-body-consumed', { method, path: url.pathname, status: response.status }); return body; };
        }
        return response;
      } catch (error) { if (observed) record('http-rejected', { method, path: url.pathname }); throw error; }
    };
    let previous = '';
    new MutationObserver(() => {
      const settingsMounted = Boolean(document.querySelector('[name="currentPassword"]'));
      const loginMounted = Boolean(document.querySelector('#login-password'));
      const state = `${settingsMounted}:${loginMounted}:${location.pathname}`;
      if (state !== previous) { previous = state; record('dom-commit', { settingsMounted, loginMounted }); }
    }).observe(document, { childList: true, subtree: true });
    record('document-start');
  });
  return async (phase = 'final') => {
    if (!page.isClosed()) {
      // Flush outstanding binding calls before saving; captured spans intentional full-document navigation.
      await page.evaluate(() => window.__authTriageRecord({ event: 'checkpoint' }));
      const file = info.outputPath(`auth-navigation-${phase}.json`);
      await writeFile(file, JSON.stringify(captured, null, 2));
      await info.attach(`auth-navigation-${phase}`, { path: file, contentType: 'application/json' });
    }
  };
}
