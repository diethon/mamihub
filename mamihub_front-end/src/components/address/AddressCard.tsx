import type { ReactNode } from 'react';
import { MapPin, Pencil, Trash2 } from 'lucide-react';
import type { ShippingAddress } from '../../types';
import { Button } from '../ui/button';

export function AddressCard({ address, selected, onSelect, onEdit, onDelete, onSetDefault, disabled, children }: {
  address: ShippingAddress; selected?: boolean; onSelect?: () => void; onEdit?: () => void;
  onDelete?: () => void; onSetDefault?: () => void; disabled?: boolean; children?: ReactNode;
}) {
  return <article className={`min-w-0 rounded-2xl border bg-white p-5 md:p-6 ${selected ? 'border-primary bg-surface-container-low' : 'border-border'}`}>
    <div className="flex items-start gap-3"><MapPin size={20} className="mt-1 shrink-0 text-primary" /><div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">{onSelect && <input type="radio" name="checkout-address" aria-label={`Chọn địa chỉ ${address.recipientName}`} checked={selected} onChange={onSelect} className="accent-primary" />}<h3 className="font-semibold">{address.recipientName}</h3><span className="text-sm text-secondary">{address.phone}</span>{address.isDefault && <span className="rounded-full bg-surface-container-low px-3 py-1 text-xs font-medium text-primary">Mặc định</span>}</div>
      <p className="mt-3 break-words text-sm leading-relaxed text-secondary">{address.formattedAddress ?? address.address}</p>
      {address.instructions && <p className="mt-2 break-words text-sm text-secondary">Ghi chú: {address.instructions}</p>}
    </div></div>
    {(onEdit || onDelete || onSetDefault) && <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border pt-3">{onSetDefault && !address.isDefault && <Button variant="ghost" size="sm" disabled={disabled} onClick={onSetDefault}>Đặt mặc định</Button>}{onEdit && <Button variant="outline" size="sm" onClick={onEdit}><Pencil size={15} />Sửa</Button>}{onDelete && <Button variant="ghost" size="sm" onClick={onDelete} className="text-destructive"><Trash2 size={15} />Xóa</Button>}</div>}
    {children}
  </article>;
}
