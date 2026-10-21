import { FREE_EXCHANGE_ENABLED } from '../../../lib/features';
import { LocationSelect } from '../../../components/address/LocationSelect';
import { useSearchParams } from 'react-router';
import { useDemo } from '../../../context/DemoContext';
import type { ListingFilters } from '../../../lib/filterProducts';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Button } from '../../../components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MAX_LISTING_PRICE } from '../../../lib/listingPrice';
import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

const priceSchema = z.object({
  min: z.string().regex(/^\d*$/, 'Nhập số tiền hợp lệ.').transform(value => Number(value || 0)).pipe(z.number().int().min(0).max(MAX_LISTING_PRICE, 'Giá không được vượt quá 1.000.000.000đ.')),
  max: z.string().regex(/^\d*$/, 'Nhập số tiền hợp lệ.').transform(value => Number(value || MAX_LISTING_PRICE)).pipe(z.number().int().min(0).max(MAX_LISTING_PRICE, 'Giá không được vượt quá 1.000.000.000đ.')),
}).refine(values => values.min <= values.max, { path: ['max'], message: 'Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu.' });

function PriceFilters({ filters, onChange }: { filters: ListingFilters; onChange: (value: ListingFilters) => void }) {
  const priceId = useId();
  const form = useForm<z.input<typeof priceSchema>, unknown, z.output<typeof priceSchema>>({ resolver: zodResolver(priceSchema), defaultValues: { min: String(filters.min), max: filters.max === MAX_LISTING_PRICE ? '' : String(filters.max) } });
  return <form className="space-y-3" noValidate onSubmit={form.handleSubmit(values => onChange({ ...filters, ...values }))}>
    <fieldset>
      <legend className="mb-3 text-sm font-semibold">Khoảng giá (VNĐ)</legend>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label className="text-xs text-secondary" htmlFor={`${priceId}-min`}>Từ</Label><Input className="h-10 rounded-xl shadow-none" id={`${priceId}-min`} inputMode="numeric" {...form.register('min')} /></div>
        <div className="space-y-2"><Label className="text-xs text-secondary" htmlFor={`${priceId}-max`}>Đến</Label><Input className="h-10 rounded-xl shadow-none" id={`${priceId}-max`} inputMode="numeric" placeholder="Không giới hạn" {...form.register('max')} /></div>
      </div>
    </fieldset>
    {(form.formState.errors.min || form.formState.errors.max) && <p role="alert" className="text-sm text-danger">{form.formState.errors.min?.message ?? form.formState.errors.max?.message}</p>}
    <Button className="h-10 w-full rounded-xl border-secondary-container text-primary shadow-none hover:bg-surface-container-low" variant="outline" type="submit">Áp dụng giá</Button>
  </form>;
}

export function MarketplaceFilters({ filters, onChange, onReset, giveaway = false }: {
  filters: ListingFilters; onChange: (value: ListingFilters) => void; onReset: () => void;
  giveaway?: boolean;
}) {
  const { categories } = useDemo();
  const [params, setParams] = useSearchParams();
  const toggle = (items: string[], value: string) => items.includes(value) ? items.filter(item => item !== value) : [...items, value];
  return <div className="space-y-6 text-sm">
    <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-4">
      <h2 className="text-base font-semibold">Bộ lọc</h2>
      <Button className="h-auto px-0 text-[13px] text-primary hover:text-action-hover" variant="link" onClick={onReset}>Đặt lại</Button>
    </div>
    <details open className="explore-filter-group">
      <summary className="flex cursor-pointer items-center justify-between gap-2 rounded-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">Danh mục sản phẩm<ChevronDown size={16} className="shrink-0 text-secondary" aria-hidden="true" /></summary>
      <fieldset className="mt-3 space-y-1">
        <legend className="sr-only">Danh mục sản phẩm</legend>
        {categories?.map(category => <label key={category.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg py-2 transition-colors hover:bg-surface-container-low">
          <span className="flex min-w-0 items-center gap-2.5"><input type="checkbox" className="size-4 shrink-0 rounded accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" checked={filters.categories.includes(category.id) || filters.categories.includes(category.slug)} onChange={() => onChange({ ...filters, categories: toggle(filters.categories.filter(id => id !== category.slug), category.id) })} /><span>{category.name}</span></span>
          <span className="shrink-0 text-xs tabular-nums text-secondary">{category.listingCount}</span>
        </label>)}
      </fieldset>
    </details>
    {FREE_EXCHANGE_ENABLED && !giveaway && <label className="block space-y-3 border-t border-border/60 pt-5">
      <span className="font-semibold">Loại tin đăng</span>
      <select aria-label="Loại tin đăng" className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary" value={params.get('listingType') ?? ''} onChange={event => { const next = new URLSearchParams(params); if (event.target.value) next.set('listingType', event.target.value); else next.delete('listingType'); next.set('page', '1'); setParams(next); }}>
        <option value="">Tất cả</option><option value="SALE">Đang bán</option><option value="FREE_EXCHANGE">Cho tặng 0đ</option>
      </select>
    </label>}
    {!giveaway && <div className="border-t border-border/60 pt-5"><PriceFilters key={`${filters.min}-${filters.max}`} filters={filters} onChange={onChange} /></div>}
    <details open className="explore-filter-group border-t border-border/60 pt-5">
      <summary className="flex cursor-pointer items-center justify-between rounded-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">Tình trạng<ChevronDown size={16} className="text-secondary" aria-hidden="true" /></summary>
      <fieldset className="mt-3 space-y-1">
        <legend className="sr-only">Tình trạng</legend>
        {(['NEW', 'LIKE_NEW', 'GOOD', 'USED'] as const).map(value => <label key={value} className="flex cursor-pointer items-center gap-2.5 rounded-lg py-2 transition-colors hover:bg-surface-container-low">
          <input type="checkbox" className="size-4 rounded accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" checked={filters.conditions.includes(value)} onChange={() => onChange({ ...filters, conditions: filters.conditions.includes(value) ? filters.conditions.filter(item => item !== value) : [...filters.conditions, value] })} />
          {({ NEW: 'Mới 100%', LIKE_NEW: 'Như mới', GOOD: 'Còn tốt', USED: 'Đã sử dụng' })[value]}
        </label>)}
      </fieldset>
    </details>
    <div className="border-t border-border/60 pt-5 [&_select]:h-10 [&_label]:font-semibold">
      <LocationSelect provinceOnly provinceCode={params.get('provinceCode') ?? ''} wardCode="" onChange={provinceCode => { const next = new URLSearchParams(params); next.delete('location'); if (provinceCode) next.set('provinceCode', provinceCode); else next.delete('provinceCode'); next.set('page', '1'); setParams(next); }} />
    </div>
  </div>;
}
