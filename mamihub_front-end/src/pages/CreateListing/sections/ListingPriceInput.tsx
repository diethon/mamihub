import { Controller, type UseFormReturn } from 'react-hook-form';
import type { ListingInput, ListingValues } from '../listingSchema';
import { displayPrice, priceDigits } from '../listingPrice';

export function ListingPriceInput({ form, name, id, readOnly = false }: {
  form: UseFormReturn<ListingInput, unknown, ListingValues>;
  name: 'price' | 'originalPrice';
  id: string;
  readOnly?: boolean;
}) {
  return <Controller control={form.control} name={name} render={({ field, fieldState }) => <>
    <div className="relative flex items-center">
      <input
        {...field}
        id={id}
        type="text"
        inputMode="numeric"
        placeholder="0"
        readOnly={readOnly}
        value={displayPrice(field.value)}
        className="h-12 w-full rounded-xl border border-border-brand bg-surface-container-low pl-4 pr-16 text-base font-semibold text-on-surface transition-colors focus:bg-surface-container-lowest focus-visible:outline-2 focus-visible:outline-primary read-only:text-secondary aria-invalid:border-error"
        aria-invalid={Boolean(fieldState.error)}
        aria-describedby={fieldState.error ? `${id}-error` : undefined}
        onKeyDown={event => {
          const input = event.currentTarget;
          const start = input.selectionStart ?? 0;
          if (start !== input.selectionEnd) return;
          // Delete a digit as well when the caret sits next to a grouping dot.
          if (event.key === 'Backspace' && input.value[start - 1] === '.') input.setSelectionRange(Math.max(0, start - 2), start);
          if (event.key === 'Delete' && input.value[start] === '.') input.setSelectionRange(start, start + 2);
        }}
        onChange={event => {
          const input = event.currentTarget;
          const entered = input.value;
          const caret = input.selectionStart ?? entered.length;
          const digitsBeforeCaret = entered.slice(0, caret).replace(/\D/g, '').length;
          const raw = priceDigits(entered);
          // Keep invalid characters for the existing schema to report, rather than turning negatives into positive prices.
          field.onChange(/^\d*$/.test(raw) ? raw : entered);
          requestAnimationFrame(() => {
            if (document.activeElement !== input) return;
            let position = 0;
            let digits = 0;
            while (position < input.value.length && digits < digitsBeforeCaret) {
              if (/\d/.test(input.value[position])) digits++;
              position++;
            }
            input.setSelectionRange(position, position);
          });
        }}
      />
      <span className="pointer-events-none absolute right-4 text-sm font-medium text-secondary">VNĐ</span>
    </div>
    {fieldState.error && <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-error">{fieldState.error.message}</p>}
  </>} />;
}
