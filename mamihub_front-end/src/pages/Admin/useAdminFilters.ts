import { useSearchParams } from 'react-router';

export function useAdminFilters(defaults: Record<string, string> = {}) {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => [key, params.get(key) ?? fallback]));
  const rawPage = Number(params.get('page') ?? 1);
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 100000 ? rawPage : 1;
  const setFilter = (key: string, value: string) => { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); next.delete('page'); setParams(next); };
  const setPage = (value: number) => { const next = new URLSearchParams(params); next.set('page', String(value)); setParams(next); };
  return { filters, page, setFilter, setPage };
}
