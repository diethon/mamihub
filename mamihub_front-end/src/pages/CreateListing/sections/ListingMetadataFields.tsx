import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import type { ListingInput, ListingValues } from '../listingSchema';
import { USAGE_DURATIONS, USAGE_DURATION_LABELS, LISTING_ACCESSORIES, WARRANTY_STATUSES } from '../../../types/listingMetadata';
import { listingCategoryFields } from '../listingCategoryFields';
import type { Category } from '../../../types';

type Form = UseFormReturn<ListingInput, unknown, ListingValues>;
const control = 'mt-2 min-h-10 w-full rounded-xl border border-border bg-surface-container-low px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-action';
const accessoryLabels = ['Đầy đủ phụ kiện', 'Hộp', 'Sách hướng dẫn', 'Hóa đơn', 'Phụ kiện bổ sung', 'Khác'];

export function ListingIdentityFields({ form }: { form: Form }) {
  return <div className="grid gap-4 sm:grid-cols-2">
    <div><Label htmlFor="listing-brand">Thương hiệu <span className="text-xs font-normal text-secondary">(Khuyến nghị)</span></Label><Input id="listing-brand" className={control} maxLength={100} placeholder="Ví dụ: IKEA, Joie…" {...form.register('brand')} /></div>
    <div><Label htmlFor="listing-model">Model / Dòng sản phẩm <span className="text-xs font-normal text-secondary">(Tùy chọn)</span></Label><Input id="listing-model" className={control} maxLength={100} placeholder="Ví dụ: ANTILOP, Mimzy Snacker…" {...form.register('model')} /></div>
  </div>;
}

export function ListingConditionFields({ form }: { form: Form }) {
  const hasDefects = useWatch({ control: form.control, name: 'hasDefects' });
  return <div className="mt-4 space-y-4 border-t border-border pt-4">
    <div><Label htmlFor="listing-usage">Thời gian đã sử dụng <span className="text-xs font-normal text-secondary">(Khuyến nghị)</span></Label>
      <Controller control={form.control} name="usageDuration" render={({ field }) => <select id="listing-usage" className={control} {...field} value={field.value ?? ''} onChange={event => form.setValue('usageDuration', USAGE_DURATIONS.find(value => value === event.target.value) ?? '', { shouldDirty: true, shouldTouch: true, shouldValidate: true })}><option value="">Chưa cung cấp</option>{USAGE_DURATIONS.map(value => <option key={value} value={value}>{USAGE_DURATION_LABELS[value]}</option>)}</select>} />
      <p className="mt-1 text-xs leading-5 text-secondary">Thời gian món đồ đã được dùng, khác với độ tuổi phù hợp cho bé.</p>
    </div>
    <fieldset className="space-y-2"><legend className="text-sm font-medium">Sản phẩm có khuyết điểm không? <span className="text-xs font-normal text-secondary">(Khuyến nghị)</span></legend>
      <Controller control={form.control} name="hasDefects" render={({ field }) => <div className="flex flex-wrap gap-2">{[{value:null,label:'Chưa cung cấp',id:'unknown'},{value:false,label:'Không',id:'no'},{value:true,label:'Có',id:'yes'}].map(({value,label,id}) => <label key={id} htmlFor={`listing-defects-${id}`} data-selected={(field.value ?? null) === value} className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm transition-colors hover:bg-secondary-container focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-action ${(field.value ?? null) === value ? 'border-primary bg-secondary-container text-action font-semibold' : 'border-border bg-surface-container-low text-secondary'}`}><input id={`listing-defects-${id}`} type="radio" name={field.name} value={id} checked={(field.value ?? null) === value} ref={id === 'unknown' ? field.ref : undefined} onBlur={field.onBlur} className="accent-action" onChange={() => {
        form.setValue('hasDefects', value, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
        if (value !== true) form.setValue('defectDescription', '', { shouldDirty: true, shouldValidate: true });
      }} />{label}</label>)}</div>} />
    </fieldset>
    {hasDefects === true && <div><Label htmlFor="listing-defects">Mô tả khuyết điểm</Label><textarea id="listing-defects" className={control} rows={3} maxLength={1500} placeholder="Ví dụ: Trầy nhẹ ở chân ghế, phai màu nhẹ, không ảnh hưởng sử dụng…" {...form.register('defectDescription')} aria-invalid={Boolean(form.formState.errors.defectDescription)} />{form.formState.errors.defectDescription && <p role="alert" className="mt-1 text-sm text-error">{form.formState.errors.defectDescription.message}</p>}<p className="mt-1 text-xs text-secondary">Bạn có thể thêm ảnh cận cảnh vào bộ ảnh sản phẩm phía trên.</p></div>}
  </div>;
}

export function ListingAdditionalFields({ form, category }: { form: Form; category?: Category }) {
  const fields = listingCategoryFields(category);
  const accessories = form.watch('accessories');
  const warranty = form.watch('warrantyStatus');
  if (!Object.values(fields).some(Boolean)) return null;
  return <details className="rounded-2xl border border-border bg-white p-5 md:p-6">
    <summary className="cursor-pointer text-sm font-semibold text-on-surface focus-visible:outline-2 focus-visible:outline-action">Thông tin bổ sung <span className="font-normal text-secondary">· Tùy chọn</span></summary>
    <div className="mt-4 space-y-4">
      {fields.clothing && <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="listing-size">Size</Label><Input id="listing-size" className={control} maxLength={50} placeholder="Ví dụ: 80, 6–9 tháng…" {...form.register('clothingSize')} /></div><div><Label htmlFor="listing-material">Chất liệu</Label><Input id="listing-material" className={control} maxLength={100} placeholder="Ví dụ: Cotton 100%" {...form.register('material')} /></div></div>}
      {fields.nutrition && <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="listing-expiry">Hạn sử dụng</Label><Input id="listing-expiry" type="date" className={control} {...form.register('expiresAt')} /></div><div><Label htmlFor="listing-quantity-label">Dung tích / Khối lượng</Label><Input id="listing-quantity-label" className={control} maxLength={50} placeholder="Ví dụ: 800g, 200ml" {...form.register('quantityLabel')} /></div><div><Label htmlFor="listing-sealed">Tình trạng niêm phong</Label><select id="listing-sealed" className={control} {...form.register('isSealed')}><option value="">Chưa cung cấp</option><option value="YES">Còn nguyên niêm phong</option><option value="NO">Đã mở niêm phong</option></select></div></div>}
      {fields.accessories && <fieldset><legend className="text-sm font-medium">Phụ kiện đi kèm</legend><div className="mt-2 grid gap-3 sm:grid-cols-2">{LISTING_ACCESSORIES.map((value,index) => <label key={value} className="flex items-center gap-2 text-sm text-secondary"><input type="checkbox" value={value} className="size-4 accent-primary" {...form.register('accessories')} />{accessoryLabels[index]}</label>)}</div>{accessories.includes('OTHER') && <div className="mt-3"><Label htmlFor="listing-accessories-other">Phụ kiện khác</Label><Input id="listing-accessories-other" className={control} maxLength={300} {...form.register('accessoriesOther')} /></div>}</fieldset>}
      {fields.warranty && <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="listing-warranty">Bảo hành</Label><select id="listing-warranty" className={control} {...form.register('warrantyStatus')}><option value="">Chưa cung cấp</option>{WARRANTY_STATUSES.map(value => <option key={value} value={value}>{value === 'ACTIVE' ? 'Còn bảo hành' : 'Không / Hết bảo hành'}</option>)}</select></div>{warranty === 'ACTIVE' && <div><Label htmlFor="listing-warranty-date">Hạn bảo hành <span className="text-xs text-secondary">(Tùy chọn)</span></Label><Input id="listing-warranty-date" className={control} type="date" {...form.register('warrantyExpiresAt')} /></div>}</div>}
    </div>
  </details>;
}
