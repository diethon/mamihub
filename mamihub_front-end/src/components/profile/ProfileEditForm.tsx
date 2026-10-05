import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { marketplace } from '../../api/marketplace.api';
import { useDemo } from '../../context/DemoContext';
import { LocationSelect } from '../address/LocationSelect';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { AvatarEditor } from './AvatarEditor';
const schema = z.object({ name: z.string().trim().min(2).max(100), provinceCode: z.string(), wardCode: z.string() }).refine(v => (!v.provinceCode && !v.wardCode) || /^\d{2}$/.test(v.provinceCode) && /^\d{5}$/.test(v.wardCode), { path: ['wardCode'], message: 'Chọn đủ tỉnh/thành phố và phường/xã' });
export function ProfileEditForm({ onSaved }: { onSaved: () => void }) {
  const { user } = useDemo(); const client = useQueryClient(); const [error, setError] = useState<string>();
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: user?.name ?? '', provinceCode: user?.provinceCode ?? '', wardCode: user?.wardCode ?? '' } });
  const values = useWatch({ control: form.control });
  return <form className="space-y-4" onSubmit={form.handleSubmit(async data => { setError(undefined); try { await marketplace.updateProfile({ name: data.name, ...(data.provinceCode ? { provinceCode: data.provinceCode, wardCode: data.wardCode } : {}) }); await client.invalidateQueries({queryKey:['session']}); onSaved(); } catch(e) {setError(e instanceof Error ? e.message : 'Không lưu được hồ sơ.');} })}>
    <div className="flex items-center gap-4 rounded-2xl bg-surface-container-low p-4"><div className="relative"><div className="flex size-20 items-center justify-center overflow-hidden rounded-full bg-secondary-container font-display text-3xl font-bold text-primary">{user?.avatar ? <img src={user.avatar} alt="" className="size-full object-cover" /> : user?.name.charAt(0)}</div><div className="absolute -bottom-1 -right-1"><AvatarEditor /></div></div><div><p className="font-semibold">Ảnh đại diện</p><p className="mt-1 text-xs text-secondary">JPG, PNG hoặc WebP · Tối đa 5MB</p></div></div>
    <Label className="grid gap-2">Họ và tên<Input {...form.register('name')} /></Label>
    <Label className="grid gap-2">Email<Input value={user?.email ?? ''} readOnly autoComplete="email" className="bg-surface-container-low text-secondary" /></Label>
    <LocationSelect provinceCode={values.provinceCode ?? ''} wardCode={values.wardCode ?? ''} onChange={(p,w) => {form.setValue('provinceCode',p);form.setValue('wardCode',w);}} />
    <p className="text-xs text-secondary">Khu vực này hiển thị công khai. Địa chỉ nhận hàng chi tiết được quản lý riêng.</p>
    {Object.values(form.formState.errors).map((e,i) => <p key={i} role="alert">{e.message}</p>)}{error && <p role="alert">{error}</p>}
    <Button type="submit" disabled={form.formState.isSubmitting}>Xác nhận</Button>
  </form>;
}
