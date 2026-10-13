import { useEffect, useRef } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import type { ShippingAddress } from '../../types';
import type { ListingInput, ListingValues } from './listingSchema';
import { listingArea } from '../../lib/listingAddressStorage';

interface ListingAddress {
  provinceCode: string;
  wardCode: string;
  addressLine: string;
}
const addressFields = ['provinceCode', 'wardCode', 'addressLine'] as const;

function validAddress(value: unknown): value is ListingAddress {
  if (!value || typeof value !== 'object') return false;
  return 'provinceCode' in value && typeof value.provinceCode === 'string' && /^\d{2}$/.test(value.provinceCode)
    && 'wardCode' in value && typeof value.wardCode === 'string' && /^\d{5}$/.test(value.wardCode)
    && 'addressLine' in value && typeof value.addressLine === 'string' && value.addressLine.length <= 300;
}

// Persist coarse area only. A DB-owned default may fill a live form, never browser street storage.
export function useListingAddress(
  form: UseFormReturn<ListingInput, unknown, ListingValues>,
  userId: string | undefined,
  editing: boolean,
  addresses: ShippingAddress[],
) {
  const restored = useRef(false);
  const [provinceCode, wardCode] = useWatch({ control: form.control, name: addressFields });
  const key = userId ? `mamihub-listing-address:v1:${userId}` : undefined;
  const defaultAddress = addresses.find(address => address.userId === userId && address.isDefault);
  const dirty = addressFields.some(field => form.getFieldState(field).isDirty);

  useEffect(() => {
    if (!key || editing || restored.current) return;
    // Late account/address requests must never replace what the seller has entered.
    if (dirty) { restored.current = true; return; }
    let remembered: unknown;
    try { remembered = JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { /* Storage may be unavailable or malformed. */ }
    const fallback = defaultAddress && {
      provinceCode: defaultAddress.provinceCode,
      wardCode: defaultAddress.wardCode,
      addressLine: defaultAddress.addressLine ?? '',
    };
    const area = listingArea(remembered);
    const address = area ? { ...area, addressLine: '' } : validAddress(fallback) ? fallback : undefined;
    if (!address) return;
    restored.current = true;
    form.setValue('provinceCode', address.provinceCode);
    form.setValue('wardCode', address.wardCode);
    form.setValue('addressLine', address.addressLine);
  }, [key, editing, dirty, defaultAddress, form]);

  useEffect(() => {
    const address = listingArea({ provinceCode, wardCode });
    if (!key || !dirty || !address) return;
    try { localStorage.setItem(key, JSON.stringify(address)); } catch { /* Listing submission does not depend on local storage. */ }
  }, [key, dirty, provinceCode, wardCode]);
}
