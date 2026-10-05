import { useEffect, useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { locations, type AddressSuggestion, type PlaceDetail } from '../../api/locations.api';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

export function AddressAutocomplete({ value, onChange, onSelect, context = '' }: {
  value: string; context?: string; onChange: (value: string) => void; onSelect: (place: PlaceDetail, addressLine: string) => void;
}) {
  const id = useId();
  const [debounced, setDebounced] = useState('');
  const [token, setToken] = useState(() => crypto.randomUUID());
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [selecting, setSelecting] = useState(false);
  const [detailError, setDetailError] = useState<string>();
  useEffect(() => { const timer = setTimeout(() => setDebounced(value.trim()), 400); return () => clearTimeout(timer); }, [value]);
  const query = useQuery({ queryKey: ['address-suggestions', debounced, context, token], queryFn: ({ signal }) => locations.autocomplete([debounced, context].filter(Boolean).join(', ').slice(0, 200), token, signal), enabled: open && debounced.length >= 3 && debounced === value.trim(), retry: false, staleTime: 60000 });
  const suggestions = debounced === value.trim() ? query.data ?? [] : [];
  async function choose(suggestion: AddressSuggestion) {
    setSelecting(true); setDetailError(undefined);
    try { const detail = await locations.place(suggestion.placeId, token); onSelect(detail, suggestion.mainText); setOpen(false); setToken(crypto.randomUUID()); setActive(-1); }
    catch (error) { setDetailError(error instanceof Error ? error.message : 'Không thể lấy địa chỉ. Bạn có thể nhập thủ công.'); }
    finally { setSelecting(false); }
  }
  return <div className="relative space-y-2" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <Label htmlFor={id}>Địa chỉ chi tiết</Label>
    <Input id={id} role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={open && suggestions.length > 0} aria-controls={`${id}-suggestions`} aria-activedescendant={active >= 0 && suggestions[active] ? `${id}-option-${active}` : undefined} placeholder="Số nhà, tên đường, tòa nhà..." value={value} disabled={selecting} className="h-12 rounded-xl" onFocus={() => setOpen(true)} onChange={event => { onChange(event.target.value); setActive(-1); setDetailError(undefined); setOpen(true); }} onKeyDown={event => {
      if (event.key === 'Escape') { setOpen(false); setActive(-1); }
      if (open && suggestions.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); setActive(current => (current + (event.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length); }
      if (event.key === 'Enter' && open && active >= 0 && suggestions[active]) { event.preventDefault(); void choose(suggestions[active]); }
    }} />
    {open && suggestions.length > 0 && <ul id={`${id}-suggestions`} role="listbox" aria-label="Gợi ý địa chỉ" className="absolute z-30 top-full mt-1 w-full rounded-xl border border-border bg-background shadow-lg max-h-64 overflow-y-auto">{suggestions.map((item, index) => <li id={`${id}-option-${index}`} key={item.placeId} role="option" aria-selected={active === index}><button type="button" className={`w-full p-3 text-left text-sm ${active === index ? 'bg-secondary-container' : 'hover:bg-surface-container-low'}`} onMouseDown={event => event.preventDefault()} onClick={() => { void choose(item); }}><span className="block font-medium">{item.mainText}</span><span className="block text-secondary">{item.secondaryText}</span></button></li>)}<li className="px-3 py-2 text-xs text-secondary"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> / <a href="https://photon.komoot.io" target="_blank" rel="noreferrer">Photon</a></li></ul>}
    {open && query.isFetching && <p role="status" className="text-sm text-secondary">Đang tìm địa chỉ...</p>}
    {open && query.isSuccess && debounced.length >= 3 && !suggestions.length && <p role="status" className="text-sm text-secondary">Không có gợi ý. Bạn có thể nhập địa chỉ thủ công.</p>}
    {(query.isError || detailError) && <p role="status" className="text-sm text-secondary">{detailError ?? query.error?.message} Bạn vẫn có thể nhập địa chỉ chi tiết và lưu bình thường.</p>}
  </div>;
}
