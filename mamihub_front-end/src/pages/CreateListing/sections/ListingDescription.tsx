import { useRef, useState } from 'react';
import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';
import { Check, Plus } from 'lucide-react';
import type { Category } from '../../../types';
import type { ListingInput, ListingValues } from '../listingSchema';
import { listingCategoryFields } from '../listingCategoryFields';

const normalizeLine = (text: string) => text.normalize('NFKC').replace(/^\s*[•+-]\s*/, '').trim().toLocaleLowerCase('vi');
const hasFeature = (text: string, feature: string) => text.split('\n').some(line => normalizeLine(line) === normalizeLine(feature));

export function ListingDescription({ form, category }: {
  form: UseFormReturn<ListingInput, unknown, ListingValues>; category?: Category;
}) {
  const description = useWatch({ control: form.control, name: 'description' });
  // Provenance only; text and selection always come from RHF. Draft/manual text has no ownership.
  const managed = useRef(new Map<string, { index: number; line: string }>());
  const [notice, setNotice] = useState('');
  const fields = listingCategoryFields(category);
  const features = fields.clothing ? ['Đã giặt sạch thơm tho', 'Không rách', 'Không ố màu', 'Chính hãng 100%']
    : fields.nutrition ? ['Còn hộp gốc', 'Còn nguyên tem', 'Chưa mở hộp', 'Nhãn và hạn sử dụng rõ ràng']
    : category?.slug === 'xe-day' ? ['Còn hộp gốc', 'Gấp gọn dễ dàng', 'Bánh xe hoạt động tốt', 'Có phụ kiện đi kèm']
      : fields.accessories ? ['Còn hộp gốc', 'Đã vệ sinh sạch', 'Đầy đủ phụ kiện', 'Hoạt động bình thường']
        : ['Còn hộp gốc', 'Đã vệ sinh sạch', 'Có hướng dẫn sử dụng'];
  const toggle = (feature: string) => {
    const current = form.getValues('description');
    const lines = current.split('\n');
    if (hasFeature(current, feature)) {
      const owned = managed.current.get(feature);
      if (!owned || lines[owned.index] !== owned.line) {
        setNotice('Thông tin này nằm trong mô tả bạn đã nhập hoặc chỉnh sửa. Bạn có thể sửa trực tiếp trong ô mô tả.');
        return;
      }
      lines.splice(owned.index, 1);
      managed.current.delete(feature);
      for (const item of managed.current.values()) if (item.index > owned.index) item.index--;
      form.setValue('description', lines.join('\n'), { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    } else {
      const line = `• ${feature}`;
      const prefix = current && !current.endsWith('\n') ? `${current}\n` : current;
      managed.current.set(feature, { index: prefix ? prefix.split('\n').length - 1 : 0, line });
      form.setValue('description', `${prefix}${line}`, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    }
    setNotice('');
  };
  return <section aria-label="Mô tả chi tiết sản phẩm" className="space-y-5 rounded-2xl border border-border bg-white p-5 md:p-6">
    <div className="space-y-2">
      <label htmlFor="product-desc" className="flex items-center gap-1 text-base font-semibold text-on-surface">Mô tả chi tiết sản phẩm <span className="text-action">*</span></label>
      <p id="description-help" className="text-sm leading-6 text-secondary">Mô tả tình trạng, cách sử dụng, phụ kiện đi kèm và những điều người mua nên biết.</p>
    </div>
    <Controller control={form.control} name="description" render={({ field, fieldState }) => <div>
      <textarea {...field} id="product-desc" rows={7}
        placeholder="Ví dụ: Bé sử dụng khoảng 5 tháng, sản phẩm còn mới, không rách, không ố, đi kèm hộp gốc..."
        className="block min-h-48 w-full resize-y rounded-xl border border-border bg-surface-container-lowest p-4 text-base leading-[1.6] text-on-surface placeholder:text-secondary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        aria-required="true" aria-invalid={Boolean(fieldState.error)} aria-describedby={`description-help${fieldState.error ? ' description-error' : ''}`}
        onChange={event => {
          // A manual edit destroys reliable provenance. Preserve text even if a bullet is recreated.
          managed.current.clear(); setNotice(''); field.onChange(event);
          if (fieldState.error) void form.trigger('description');
        }} />
      {fieldState.error && <p id="description-error" role="alert" className="mt-2 text-sm text-error">{fieldState.error.message}</p>}
    </div>} />
    <div className="space-y-3">
      <p className="text-sm font-medium text-on-surface">Thêm nhanh thông tin nổi bật</p>
      <div className="flex flex-wrap gap-2">
        {features.map(feature => {
          const selected = hasFeature(description, feature);
          const FeatureIcon = selected ? Check : Plus;
          return <button key={feature} type="button" aria-pressed={selected} onClick={() => toggle(feature)}
            className={`quick-tag inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action ${selected ? 'border-primary bg-secondary-container/40 text-action-hover font-medium' : 'border-border bg-white text-secondary hover:border-primary hover:bg-surface-container-low'}`}>
            <FeatureIcon aria-hidden="true" className="size-4 shrink-0" /><span>{feature}</span>
          </button>;
        })}
      </div>
      <p className="text-xs leading-5 text-secondary">Chỉ chọn thông tin bạn xác nhận đúng với sản phẩm. Đây là mô tả của người bán, chưa được MamiHub xác minh.</p>
      {notice && <p role="status" className="text-sm leading-6 text-secondary">{notice}</p>}
    </div>
  </section>;
}
