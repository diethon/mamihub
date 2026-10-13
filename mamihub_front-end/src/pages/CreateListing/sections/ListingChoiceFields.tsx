import { useWatch, type UseFormReturn } from 'react-hook-form';
import { Check } from 'lucide-react';
import type { ListingInput, ListingValues } from '../listingSchema';
import { Input } from '../../../components/ui/input';
import { MAX_RECOMMENDED_AGE_MONTHS, RECOMMENDED_AGE_PRESETS, formatRecommendedAgeRange } from '../listingAge';

type Form = UseFormReturn<ListingInput, unknown, ListingValues>;
const options = [
  { value: 'NEW', label: 'Mới nguyên tem' },
  { value: 'LIKE_NEW', label: 'Như mới (95–99%)' },
  { value: 'GOOD', label: 'Tốt (80–90%)' },
  { value: 'USED', label: 'Đã dùng nhiều' },
] as const;
const choiceClass = (selected: boolean) => `inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-sm transition-colors hover:bg-secondary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action ${selected ? 'border-primary bg-secondary-container text-action font-semibold' : 'border-border bg-surface-container-low text-secondary'}`;
const changeOptions = { shouldDirty: true, shouldTouch: true, shouldValidate: true };

export function ListingChoiceFields({ form }: { form: Form }) {
  const condition = useWatch({ control: form.control, name: 'condition' });
  const [ageMin, ageMax] = useWatch({ control: form.control, name: ['ageMin', 'ageMax'] });
  const ageErrors = form.formState.errors;
  const validateAge = () => { void form.trigger(['ageMin', 'ageMax']); };
  return <div className="space-y-4">
    <fieldset className="space-y-2">
      <legend className="text-base font-semibold">Tình trạng thực tế <span className="text-action">*</span></legend>
      <div id="condition-group" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map(option => <button key={option.value} type="button" data-condition={option.value} aria-pressed={condition === option.value}
          className={choiceClass(condition === option.value)} onClick={() => form.setValue('condition', option.value, changeOptions)}>
          {condition === option.value && <Check aria-hidden="true" className="size-4 shrink-0" />}<span>{option.label}</span>
        </button>)}
      </div>
    </fieldset>
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Độ tuổi phù hợp cho bé</legend>
      <div id="age-recommendation-group" className="flex flex-wrap gap-2">
        {RECOMMENDED_AGE_PRESETS.map(option => {
          const selected = ageMin === option.min && ageMax === option.max;
          return <button key={`${option.min}-${option.max}`} type="button" aria-pressed={selected}
            className={choiceClass(selected)} onClick={() => {
              form.setValue('ageMin', option.min, { ...changeOptions, shouldValidate: false });
              form.setValue('ageMax', option.max, { ...changeOptions, shouldValidate: false });
              validateAge();
            }}>
            {selected && <Check aria-hidden="true" className="size-4" />}{option.label}
          </button>;
        })}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label htmlFor="recommended-age-min" className="text-sm font-medium">Từ (tháng)</label>
          <Input id="recommended-age-min" type="number" inputMode="numeric" min={0} max={MAX_RECOMMENDED_AGE_MONTHS} step={1}
            aria-invalid={Boolean(ageErrors.ageMin)} aria-describedby={ageErrors.ageMin ? 'recommended-age-min-error' : 'recommended-age-help'}
            {...form.register('ageMin', { valueAsNumber: true, onChange: validateAge })} />
          {ageErrors.ageMin && <p id="recommended-age-min-error" role="alert" className="text-sm text-error">{ageErrors.ageMin.message}</p>}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="recommended-age-max" className="text-sm font-medium">Đến (tháng)</label>
          <Input id="recommended-age-max" type="number" inputMode="numeric" min={0} max={MAX_RECOMMENDED_AGE_MONTHS} step={1}
            aria-invalid={Boolean(ageErrors.ageMax)} aria-describedby={ageErrors.ageMax ? 'recommended-age-max-error' : 'recommended-age-help'}
            {...form.register('ageMax', { valueAsNumber: true, onChange: validateAge })} />
          {ageErrors.ageMax && <p id="recommended-age-max-error" role="alert" className="text-sm text-error">{ageErrors.ageMax.message}</p>}
        </div>
      </div>
      <p className="text-sm font-medium text-on-surface">Phù hợp: {formatRecommendedAgeRange(ageMin, ageMax)}</p>
      <p id="recommended-age-help" className="text-xs leading-5 text-secondary">Chọn mốc gợi ý hoặc nhập khoảng tuổi từ 0–216 tháng (18 tuổi). Ví dụ: 24–60 tháng là 2–5 tuổi.</p>
      <p className="text-xs leading-5 text-secondary">Độ tuổi khuyến nghị cho bé, khác với thời gian sản phẩm đã được sử dụng.</p>
    </fieldset>
  </div>;
}
