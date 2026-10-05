import { api, jsonBody } from './client';
import type { ShippingAddress } from '../types';
export interface AddressInput {
  recipientName: string; phone: string; provinceCode: string; wardCode: string;
  addressLine: string; instructions: string; isDefault: boolean;
  placeId?: string; latitude?: number; longitude?: number;
}
export const addressesApi = {
  list: () => api<ShippingAddress[]>('/addresses'),
  save: (values: AddressInput, id?: string) => api<ShippingAddress>(id ? `/addresses/${id}` : '/addresses', jsonBody(values, id ? 'PATCH' : 'POST')),
  remove: (id: string) => api(`/addresses/${id}`, { method: 'DELETE' }),
  makeDefault: (id: string) => api<ShippingAddress>(`/addresses/${id}/default`, { method: 'PATCH' }),
};
