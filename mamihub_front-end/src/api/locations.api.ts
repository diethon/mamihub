import { api } from './client';
export interface Province { code: string; name: string }
export interface Ward extends Province { provinceCode: string }
export interface AddressSuggestion { placeId: string; description: string; mainText: string; secondaryText: string }
export interface PlaceDetail { placeId: string; formattedAddress: string; latitude?: number; longitude?: number }
export const locations = {
  provinces: () => api<Province[]>('/locations/provinces'),
  wards: (code: string) => api<Ward[]>(`/locations/provinces/${encodeURIComponent(code)}/wards`),
  autocomplete: (q: string, sessionToken: string, signal?: AbortSignal) => api<AddressSuggestion[]>(`/locations/autocomplete?${new URLSearchParams({ q, sessionToken })}`, { signal }),
  place: (id: string, sessionToken: string) => api<PlaceDetail>(`/locations/places/${encodeURIComponent(id)}?${new URLSearchParams({ sessionToken })}`),
};
