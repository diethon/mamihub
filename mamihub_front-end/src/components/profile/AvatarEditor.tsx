import { LoadingMark } from '../common/LoadingIndicator';
import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { marketplace } from '../../api/marketplace.api';
import { Button } from '../ui/button';

export function AvatarEditor() {
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  return <><Button type="button" variant="outline" size="icon" className="rounded-full bg-white" aria-label="Đổi ảnh đại diện" title="Đổi ảnh đại diện" disabled={pending} onClick={() => input.current?.click()}>{pending ? <LoadingMark size={18} className="" /> : <Camera size={18} />}</Button><input ref={input} aria-label="Đổi ảnh đại diện" type="file" accept="image/jpeg,image/png,image/webp" disabled={pending} tabIndex={-1} onChange={async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { toast.error('Chọn ảnh JPG, PNG, WebP tối đa 5MB.'); return; }
    setPending(true);
    try { const upload = (await marketplace.upload([file]))[0]; if (!upload) throw new Error('Không tải được ảnh.'); await marketplace.updateAvatar(upload.id); await client.invalidateQueries({ queryKey: ['session'] }); toast.success('Đã cập nhật ảnh đại diện.'); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Không thể cập nhật ảnh.'); }
    finally { setPending(false); }
  }} className="hidden" /></>;
}