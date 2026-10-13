import { QueryClient, hashKey } from '@tanstack/react-query';
import { accessToken, refreshToken, sessionGeneration, setSession, subscribeSession } from './client';

const publicRoots = new Set(['categories', 'provinces', 'wards']);
const privateKey = (key: readonly unknown[]) => !publicRoots.has(String(key[0]));
export function bindAuthCache(client: QueryClient): () => void {
  client.setDefaultOptions({ ...client.getDefaultOptions(), queries: {
    ...client.getDefaultOptions().queries,
    retry: (count, error) => error.name !== 'AbortError' && count < 1,
    queryKeyHashFn: key => hashKey(privateKey(key) ? [...key, { sessionGeneration: sessionGeneration() }] : key),
  } });
  const unsubscribe = subscribeSession(() => {
    void client.cancelQueries({ predicate: query => privateKey(query.queryKey) });
    client.removeQueries({ predicate: query => privateKey(query.queryKey) });
    client.getMutationCache().clear();
  });
  const rotated = (event: Event) => {
    const actor: unknown = event instanceof CustomEvent ? event.detail : undefined;
    const previous = client.getQueryData<{ id: string; role: string }>(['session']);
    if (previous && actor && typeof actor === 'object' && 'id' in actor && 'role' in actor
      && (previous.id !== actor.id || previous.role !== actor.role)) {
      const access = accessToken(); const refresh = refreshToken();
      // A changed server actor/role is a boundary even when the token rotation itself succeeded.
      setSession(access && refresh ? { accessToken: access, refreshToken: refresh } : null);
    } else void client.invalidateQueries({ queryKey: ['session'] });
  };
  window.addEventListener('mamihub-session-rotated', rotated);
  return () => { unsubscribe(); window.removeEventListener('mamihub-session-rotated', rotated); };
}
