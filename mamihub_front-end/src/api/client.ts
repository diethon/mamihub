export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, message: string, code?: string) { super(message); this.status = status; this.code = code; }
}
const baseUrl = import.meta.env?.VITE_API_URL ?? 'http://localhost:3000/api';
export const apiOrigin = new URL(baseUrl, window.location.origin).origin;
export function accessToken(): string | undefined { return session?.accessToken; }
const sessionKey = 'mamihub-session';
interface Session { accessToken: string; refreshToken: string }
function sessionProjection(value: unknown): Session | null {
  if (!value || typeof value !== 'object' || !('accessToken' in value) || !('refreshToken' in value)
    || typeof value.accessToken !== 'string' || !value.accessToken.trim()
    || typeof value.refreshToken !== 'string' || !value.refreshToken.trim()) return null;
  return { accessToken: value.accessToken, refreshToken: value.refreshToken };
}
function persistSession(value: Session | null): void {
  try { if (value) sessionStorage.setItem(sessionKey, JSON.stringify(value)); else sessionStorage.removeItem(sessionKey); } catch { /* Storage is optional. */ }
}
function readSession(): Session | null {
  try {
    const projected = sessionProjection(JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null'));
    persistSession(projected);
    return projected;
  } catch { /* Signed-out session when storage is unavailable or corrupted. */ }
  persistSession(null);
  return null;
}
let session = readSession();
let generation = 0;
const pending = new Set<AbortController>();
let refreshing: { generation: number; promise: Promise<void> } | undefined;
export function sessionGeneration(): number { return generation; }
export function subscribeSession(listener: () => void): () => void {
  window.addEventListener('mamihub-session', listener);
  return () => window.removeEventListener('mamihub-session', listener);
}
export function assertSessionGeneration(expected: number): void {
  if (generation !== expected) throw new DOMException('Session changed', 'AbortError');
}
export function setSession(next: Session | null): void {
  session = sessionProjection(next);
  generation++;
  for (const controller of pending) controller.abort();
  refreshing = undefined;
  persistSession(session);
  window.dispatchEvent(new Event('mamihub-session'));
}
export function hasSession(): boolean { return session !== null; }
export function refreshToken(): string | undefined { return session?.refreshToken; }
export async function api<T>(path: string, options: RequestInit = {}, retry = true, readResponse?: (response: Response) => Promise<T>): Promise<T> {
  const expected = generation;
  const startingToken = session?.accessToken;
  // Public logout only revokes the supplied refresh token; let best-effort revocation finish after a new login.
  const revocationOnly = path === '/auth/logout' && options.method === 'POST';
  const assertCurrent = () => { if (!revocationOnly) assertSessionGeneration(expected); };
  const controller = new AbortController();
  if (!revocationOnly) pending.add(controller);
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once: true });
  if (options.signal?.aborted) controller.abort();
  try {
    const headers = new Headers(options.headers);
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    if (session) headers.set('Authorization', `Bearer ${session.accessToken}`);
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers, signal: controller.signal, credentials: 'include' });
    assertCurrent();
    if (response.status === 401 && session && retry && (!path.startsWith('/auth/') || path === '/auth/change-password')) {
      if (session.accessToken !== startingToken) return api<T>(path, options, false, readResponse);
      if (!refreshing || refreshing.generation !== expected) {
        const promise = api<Session>('/auth/refresh', { method: 'POST', body: JSON.stringify({ token: session.refreshToken }) }, false)
          .then(value => {
            assertSessionGeneration(expected);
            const projected = sessionProjection(value);
            if (!projected) throw new ApiError(401, 'Invalid session response');
            // Rotation preserves the same boundary; it must not remount forms or cancel sibling recovery.
            session = projected; persistSession(session);
          const actor = 'user' in value && value.user && typeof value.user === 'object'
            && 'id' in value.user && typeof value.user.id === 'string'
            && 'role' in value.user && (value.user.role === 'USER' || value.user.role === 'ADMIN')
            ? { id: value.user.id, role: value.user.role } : undefined;
          window.dispatchEvent(new CustomEvent('mamihub-session-rotated', { detail: actor }));
          }).catch(error => { if (generation === expected) setSession(null); throw error; })
          .finally(() => { if (refreshing?.generation === expected) refreshing = undefined; });
        refreshing = { generation: expected, promise };
      }
      await refreshing.promise;
      assertSessionGeneration(expected);
      return api<T>(path, options, false, readResponse);
    }
    if (response.ok && readResponse) { const result = await readResponse(response); assertCurrent(); return result; }
    const body: unknown = await response.json().catch(() => null);
    assertCurrent();
    if (!response.ok) {
      let message = 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
      if (body && typeof body === 'object' && 'message' in body) {
        if (typeof body.message === 'string') message = body.message;
        else if (Array.isArray(body.message)) message = body.message.filter(value => typeof value === 'string').join(' ');
      }
      const code = body && typeof body === 'object' && 'code' in body && typeof body.code === 'string' ? body.code : undefined;
      throw new ApiError(response.status, message, code);
    }
    return body as T;
  } finally { pending.delete(controller); options.signal?.removeEventListener('abort', abort); }
}
export const jsonBody = (body: unknown, method = 'POST'): RequestInit => ({ method, body: JSON.stringify(body) });
