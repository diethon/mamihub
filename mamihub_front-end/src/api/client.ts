export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
export const apiOrigin = new URL(baseUrl, window.location.origin).origin;
export function accessToken(): string | undefined { return session?.accessToken; }
const sessionKey = 'mamihub-session';
interface Session { accessToken: string; refreshToken: string }
function readSession(): Session | null {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
    if (parsed && typeof parsed === 'object' && 'accessToken' in parsed && 'refreshToken' in parsed && typeof parsed.accessToken === 'string' && typeof parsed.refreshToken === 'string') return { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken };
  } catch { /* Signed-out session when storage is unavailable or corrupted. */ }
  return null;
}
let session = readSession();
let refreshing: Promise<void> | undefined;
export function setSession(next: Session | null): void {
  session = next;
  window.dispatchEvent(new Event('mamihub-session'));
  try { if (next) sessionStorage.setItem(sessionKey, JSON.stringify(next)); else sessionStorage.removeItem(sessionKey); } catch { /* In-memory session remains valid. */ }
}
export function hasSession(): boolean { return session !== null; }
export function refreshToken(): string | undefined { return session?.refreshToken; }
export async function api<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (session) headers.set('Authorization', `Bearer ${session.accessToken}`);
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers, credentials: 'include' });
  if (response.status === 401 && session && retry && (!path.startsWith('/auth/') || path === '/auth/change-password')) {
    refreshing ??= api<Session>('/auth/refresh', { method: 'POST', body: JSON.stringify({ token: session.refreshToken }) }, false)
      .then(setSession).catch(error => { setSession(null); throw error; }).finally(() => { refreshing = undefined; });
    await refreshing;
    return api<T>(path, options, false);
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    let message = 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
    if (body && typeof body === 'object' && 'message' in body) {
      if (typeof body.message === 'string') message = body.message;
      else if (Array.isArray(body.message)) message = body.message.filter(value => typeof value === 'string').join(' ');
    }
    throw new ApiError(response.status, message);
  }
  return body as T;
}
export const jsonBody = (body: unknown, method = 'POST'): RequestInit => ({ method, body: JSON.stringify(body) });
