import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QueryClient } from '@tanstack/react-query';
import '../../mamihub_back-end/test/network-isolation.mjs';

class MemoryStorage {
  values = new Map<string, string>();
  get length() { return this.values.size; }
  key(index: number) { return [...this.values.keys()][index] ?? null; }
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
const storage = new MemoryStorage();
const local = new MemoryStorage();
Object.defineProperty(globalThis, 'sessionStorage', { value: storage });
Object.defineProperty(globalThis, 'localStorage', { value: local });
Object.defineProperty(globalThis, 'window', { value: Object.assign(new EventTarget(), { location: { origin: 'http://localhost' } }) });
storage.setItem('mamihub-session', JSON.stringify({ accessToken: 'legacy-access', refreshToken: 'legacy-refresh', user: { email: 'synthetic@example.test' } }));
const client = await import('../src/api/client');
const { bindAuthCache } = await import('../src/api/authCache');
const { sanitizeListingAddressStorage } = await import('../src/lib/listingAddressStorage');
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; }
const login = (name: string) => {
  const result = { accessToken: `${name}-access`, refreshToken: `${name}-refresh`, user: { email: 'never-persist@example.test' } };
  client.setSession(result);
};

test('legacy session is projected immediately; login/Google-equivalent payload only persists tokens', () => {
  assert.deepEqual(JSON.parse(storage.getItem('mamihub-session')!), { accessToken: 'legacy-access', refreshToken: 'legacy-refresh' });
  login('google'); assert.deepEqual(JSON.parse(storage.getItem('mamihub-session')!), { accessToken: 'google-access', refreshToken: 'google-refresh' });
  client.setSession(null); assert.equal(storage.getItem('mamihub-session'), null);
});
test('Google REST result uses the same runtime projection without changing recipient/profile API contract', async () => {
  globalThis.fetch = async url => {
    assert.ok(String(url).endsWith('/auth/google'));
    return response({ accessToken: 'google-rest-access', refreshToken: 'google-rest-refresh', user: { id: 'GoogleUser', email: 'synthetic-google@example.test', avatar: 'synthetic-avatar' } });
  };
  const { marketplace } = await import('../src/api/marketplace.api');
  const result = await marketplace.google('synthetic-credential'); client.setSession(result);
  assert.deepEqual(JSON.parse(storage.getItem('mamihub-session')!), { accessToken: 'google-rest-access', refreshToken: 'google-rest-refresh' });
  assert.equal(result.user.id, 'GoogleUser');
});
test('multiple late responses that ignore abort cannot populate session B, including body parsing', async () => {
  login('A'); const first = deferred<Response>(); const second = deferred<Response>();
  let calls = 0; globalThis.fetch = async () => ++calls === 1 ? first.promise : second.promise;
  const a = client.api('/orders').catch(error => error); const b = client.api('/seller/orders').catch(error => error);
  login('B'); first.resolve(response({ private: 'A' })); second.resolve(response({ private: 'A' }));
  for (const error of await Promise.all([a, b])) assert.equal(error.name, 'AbortError');
  assert.equal(client.accessToken(), 'B-access');
  const body = deferred<unknown>(); globalThis.fetch = async () => Object.assign(response({}), { json: () => body.promise });
  const parsing = client.api('/orders').catch(error => error);
  await Promise.resolve(); await Promise.resolve(); login('C'); body.resolve({ private: 'B' });
  assert.equal((await parsing).name, 'AbortError');
});
test('private cache cleared and generation-scoped; public area cache survives; same actor reauth isolated', async () => {
  const cache = new QueryClient(); const unbind = bindAuthCache(cache); login('A');
  cache.setQueryData(['categories'], ['public']); cache.setQueryData(['admin', 'users'], ['private-A']); cache.setQueryData(['orders', 'A'], ['private-A']);
  const late = deferred<string[]>(); const started = deferred<void>();
  const request = cache.fetchQuery({ queryKey: ['seller-orders', 'A'], queryFn: () => { started.resolve(); return late.promise; } }).catch(error => error);
  await started.promise; const oldHashes = cache.getQueryCache().getAll().filter(query => query.queryKey[0] !== 'categories').map(query => query.queryHash);
  login('B'); late.resolve(['private-A']); await request;
  assert.equal(cache.getQueryData(['admin', 'users']), undefined); assert.equal(cache.getQueryData(['orders', 'A']), undefined);
  assert.deepEqual(cache.getQueryData(['categories']), ['public']);
  cache.setQueryData(['admin', 'users'], ['private-B']); assert.ok(!oldHashes.includes(cache.getQueryCache().find({ queryKey: ['admin', 'users'] })!.queryHash));
  client.setSession(null); login('B'); assert.equal(cache.getQueryData(['admin', 'users']), undefined);
  unbind(); cache.clear();
});
test('401 refresh is single-flight; token rotation strips profile and preserves boundary', async () => {
  login('A'); const generation = client.sessionGeneration(); let refreshes = 0;
  const ready = deferred<void>(); const release = deferred<Response>();
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith('/auth/refresh')) { refreshes++; ready.resolve(); return release.promise; }
    return response({}, new Headers(options?.headers).get('Authorization') === 'Bearer rotated' ? 200 : 401);
  };
  const one = client.api('/orders'); const two = client.api('/cart'); await ready.promise;
  release.resolve(response({ accessToken: 'rotated', refreshToken: 'rotated-refresh', user: { phone: 'synthetic' } }));
  await Promise.all([one, two]); assert.equal(refreshes, 1); assert.equal(client.sessionGeneration(), generation);
  assert.deepEqual(JSON.parse(storage.getItem('mamihub-session')!), { accessToken: 'rotated', refreshToken: 'rotated-refresh' });
});
test('refresh failure revokes session and cache; old refresh cannot clear a new session', async () => {
  const cache = new QueryClient(); const unbind = bindAuthCache(cache); login('A'); cache.setQueryData(['session'], { id: 'A' });
  globalThis.fetch = async () => response({}, 401);
  await assert.rejects(client.api('/orders')); assert.equal(client.hasSession(), false); assert.equal(cache.getQueryData(['session']), undefined);
  login('A'); const started = deferred<void>(); const late = deferred<Response>();
  globalThis.fetch = async url => { if (String(url).endsWith('/auth/refresh')) { started.resolve(); return late.promise; } return response({}, 401); };
  const request = client.api('/orders').catch(error => error); await started.promise; login('B'); late.resolve(response({}, 401)); await request;
  assert.equal(client.accessToken(), 'B-access'); unbind(); cache.clear();
});
test('optional endpoint 401 with successful recovery does not revoke valid session or loop', async () => {
  login('A'); let refreshes = 0;
  globalThis.fetch = async url => String(url).endsWith('/auth/refresh') ? (refreshes++, response({ accessToken: 'new', refreshToken: 'new-refresh' })) : response({}, 401);
  await assert.rejects(client.api('/optional'), error => error instanceof client.ApiError && error.status === 401);
  assert.equal(client.hasSession(), true); assert.equal(refreshes, 1);
});
test('a delayed old-token 401 reuses rotation instead of rotating a second time', async () => {
  login('A'); const late = deferred<Response>(); let refreshes = 0;
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith('/auth/refresh')) { refreshes++; return response({ accessToken: 'rotated', refreshToken: 'rotated-refresh' }); }
    if (new Headers(options?.headers).get('Authorization') === 'Bearer rotated') return response({});
    if (String(url).endsWith('/cart')) return late.promise;
    return response({}, 401);
  };
  const pending = client.api('/cart'); await client.api('/orders'); late.resolve(response({}, 401)); await pending;
  assert.equal(refreshes, 1);
});
test('malformed refresh response cannot keep an invalid session', async () => {
  login('A'); globalThis.fetch = async url => String(url).endsWith('/auth/refresh') ? response({ accessToken: '', refreshToken: 12, user: { email: 'synthetic' } }) : response({}, 401);
  await assert.rejects(client.api('/orders')); assert.equal(client.hasSession(), false); assert.equal(storage.getItem('mamihub-session'), null);
});
test('server role downgrade at refresh revokes admin cache but preserves the rotated valid session', async () => {
  const cache = new QueryClient(); const unbind = bindAuthCache(cache); login('A');
  cache.setQueryData(['session'], { id: 'A', role: 'ADMIN' }); cache.setQueryData(['admin', 'users'], ['private-admin']);
  const before = client.sessionGeneration();
  globalThis.fetch = async url => String(url).endsWith('/auth/refresh') ? response({ accessToken: 'user-access', refreshToken: 'user-refresh', user: { id: 'A', role: 'USER' } }) : response({}, 401);
  await assert.rejects(client.api('/seller/orders'), error => error instanceof Error && error.name === 'AbortError');
  assert.equal(client.sessionGeneration(), before + 1); assert.equal(client.accessToken(), 'user-access');
  assert.equal(cache.getQueryData(['admin', 'users']), undefined); assert.equal(cache.getQueryData(['session']), undefined);
  unbind(); cache.clear();
});
test('logout token revocation finishes without reverting a newer login', async () => {
  login('A'); const token = client.refreshToken(); client.setSession(null);
  const late = deferred<Response>(); let signal: AbortSignal | null | undefined;
  globalThis.fetch = async (_url, options) => { signal = options?.signal; assert.equal(new Headers(options?.headers).has('Authorization'), false); return late.promise; };
  const revocation = client.api('/auth/logout', client.jsonBody({ token }));
  login('B'); assert.equal(signal?.aborted, false); late.resolve(response({ message: 'Signed out' })); await revocation;
  assert.equal(client.accessToken(), 'B-access');
});
test('legacy local street fields removed for every owned prefix; unrelated storage untouched', () => {
  local.setItem('unrelated', 'keep'); local.setItem('mamihub-admin-sidebar', 'collapsed');
  local.setItem('mamihub-listing-address:v1:A', JSON.stringify({ provinceCode: '01', wardCode: '00004', addressLine: 'synthetic street', phone: 'synthetic' }));
  local.setItem('mamihub-listing-address:v1:B', '{invalid'); sanitizeListingAddressStorage();
  assert.deepEqual(JSON.parse(local.getItem('mamihub-listing-address:v1:A')!), { provinceCode: '01', wardCode: '00004' });
  assert.equal(local.getItem('mamihub-listing-address:v1:B'), null); assert.equal(local.getItem('unrelated'), 'keep'); assert.equal(local.getItem('mamihub-admin-sidebar'), 'collapsed');
});
