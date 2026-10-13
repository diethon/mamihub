/** Only navigate back to a local application path after authentication. */
export function authReturnTo(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  const path = value.split(/[?#]/)[0];
  if (['/login', '/register', '/verify-otp', '/forgot-password', '/reset-password'].includes(path)) return '/';
  return value;
}

/** Keep an explicit local destination; otherwise open the user's default workspace. */
export function authDestination(value: string | null, role: 'USER' | 'ADMIN' | undefined): string {
  const destination = authReturnTo(value);
  return role === 'ADMIN' && destination === '/' && value !== '/' ? '/admin' : destination;
}

export function authLink(path: string, search: string): string {
  const destination = new URLSearchParams(search).get('returnTo');
  if (!destination || authReturnTo(destination) === '/') return path;
  return `${path}${path.includes('?') ? '&' : '?'}returnTo=${encodeURIComponent(authReturnTo(destination))}`;
}
