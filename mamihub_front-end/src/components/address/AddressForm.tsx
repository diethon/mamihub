import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { locations } from '../../api/locations.api';
import { addressesApi } from '../../api/addresses.api';
import type { ShippingAddress } from '../../types';
import { LocationSelect } from './LocationSelect';
import { AddressAutocomplete } from './AddressAutocomplete';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Label } from '../ui/label';

const schema = z.object({ recipientName: z.string().trim().min(2, 'Nhập họ tên người nhận').max(100), phone: z.string().transform(v => v.replace(/[\s.-]/g, '').replace(/^\+84/, '0')).pipe(z.string().regex(/^0[35789]\d{8}$/, 'Số điện thoại Việt Nam chưa hợp lệ')), provinceCode: z.string().regex(/^\d{2}$/, 'Chọn tỉnh/thành phố'), wardCode: z.string().regex(/^\d{5}$/, 'Chọn phường/xã'), addressLine: z.string().trim().min(3, 'Nhập địa chỉ chi tiết').max(400), instructions: z.string().max(500), isDefault: z.boolean() });
type Values = z.input<typeof schema>;
export function AddressForm({ address, recipientName = '', onSaved, onCancel }: { address?: ShippingAddress; recipientName?: string; onSaved: (address: ShippingAddress) => void; onCancel?: () => void }) {
  const [error, setError] = useState<string>();
  const [place, setPlace] = useState<{ placeId?: string; latitude?: number; longitude?: number }>({ placeId: address?.placeId ?? undefined, latitude: address?.latitude ?? undefined, longitude: address?.longitude ?? undefined });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { recipientName: address?.recipientName ?? recipientName, phone: address?.phone ?? '', provinceCode: address?.provinceCode ?? '', wardCode: address?.wardCode ?? '', addressLine: address?.addressLine ?? address?.address ?? '', instructions: address?.instructions ?? '', isDefault: address?.isDefault ?? false } });
  const values = useWatch({ control: form.control });
  const provinces = useQuery({ queryKey: ['provinces'], queryFn: locations.provinces, staleTime: 86400000 });
  const provinceName = provinces.data?.find(p => p.code === values.provinceCode)?.name;
  return <form className="space-y-4 rounded-2xl border border-border p-4 min-w-0" onSubmit={form.handleSubmit(async data => {
    setError(undefined);
    try { onSaved(await addressesApi.save({ ...schema.parse(data), ...place }, address?.id)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Không thể lưu địa chỉ.'); }
  })}>
    <h3 className="font-headline-md text-xl font-bold">{address ? 'Sửa địa chỉ' : 'Thêm địa chỉ nhận hàng'}</h3>
    <div className="grid gap-4 sm:grid-cols-2"><Label className="grid gap-2">Họ tên người nhận<Input autoComplete="name" {...form.register('recipientName')} /></Label>
    <Label className="grid gap-2">Số điện thoại<Input type="tel" autoComplete="tel" {...form.register('phone')} /></Label></div>
    <LocationSelect provinceCode={values.provinceCode ?? ''} wardCode={values.wardCode ?? ''} onChange={(provinceCode, wardCode) => { form.setValue('provinceCode', provinceCode, { shouldValidate: true }); form.setValue('wardCode', wardCode, { shouldValidate: true }); }} />
    <AddressAutocomplete context={provinceName} value={values.addressLine ?? ''} onChange={value => { form.setValue('addressLine', value); setPlace({}); }} onSelect={(detail, line) => { form.setValue('addressLine', line, { shouldValidate: true }); setPlace({ placeId: detail.placeId, latitude: detail.latitude, longitude: detail.longitude }); }} />
    <Label className="grid gap-2">Ghi chú giao hàng (không bắt buộc)<Input {...form.register('instructions')} /></Label>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...form.register('isDefault')} /> Đặt làm địa chỉ mặc định</label>
    {Object.values(form.formState.errors).map((e, i) => <p className="text-sm text-destructive" role="alert" key={i}>{e.message}</p>)}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex gap-2"><Button disabled={form.formState.isSubmitting} type="submit">{form.formState.isSubmitting ? 'Đang lưu...' : 'Lưu địa chỉ'}</Button>{onCancel && <Button type="button" variant="outline" onClick={onCancel}>Hủy</Button>}</div>
  </form>;
}
