import { useId } from 'react';
import { useQuery } from '@tanstack/react-query';
import { locations } from '../../api/locations.api';
import { Label } from '../ui/label';
import { Button } from '../ui/button';

export function LocationSelect({ provinceCode, wardCode, onChange, provinceOnly = false }: {
  provinceCode: string; wardCode: string; provinceOnly?: boolean;
  onChange: (provinceCode: string, wardCode: string) => void;
}) {
  const id = useId();
  const provinces = useQuery({ queryKey: ['provinces'], queryFn: locations.provinces, staleTime: 86400000 });
  const wards = useQuery({ queryKey: ['wards', provinceCode], queryFn: () => locations.wards(provinceCode), enabled: Boolean(provinceCode) && !provinceOnly, staleTime: 86400000 });
  return <div className={`grid gap-4 ${provinceOnly ? '' : 'sm:grid-cols-2'}`}>
    <div className="space-y-2"><Label htmlFor={`${id}-province`}>Tỉnh / Thành phố</Label><select id={`${id}-province`} className="w-full h-12 rounded-xl border border-border bg-background px-3 text-sm" value={provinceCode} disabled={provinces.isPending} onChange={event => onChange(event.target.value, '')}><option value="">{provinces.isPending ? 'Đang tải tỉnh/thành...' : provinceOnly ? 'Tất cả tỉnh/thành' : 'Chọn tỉnh / thành phố'}</option>{provinces.data?.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select>{provinces.isError && <p role="alert" className="text-sm text-danger">{provinces.error.message} <Button variant="link" type="button" onClick={() => { void provinces.refetch(); }}>Thử lại</Button></p>}</div>
    {!provinceOnly && <div className="space-y-2"><Label htmlFor={`${id}-ward`}>Phường / Xã</Label><select id={`${id}-ward`} className="w-full h-12 rounded-xl border border-border bg-background px-3 text-sm" value={wardCode} disabled={!provinceCode || wards.isPending} onChange={event => onChange(provinceCode, event.target.value)}><option value="">{!provinceCode ? 'Chọn tỉnh/thành trước' : wards.isPending ? 'Đang tải phường/xã...' : 'Chọn phường / xã'}</option>{wards.data?.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select>{wards.isError && <p role="alert" className="text-sm text-danger">{wards.error.message} <Button variant="link" type="button" onClick={() => { void wards.refetch(); }}>Thử lại</Button></p>}</div>}
  </div>;
}
