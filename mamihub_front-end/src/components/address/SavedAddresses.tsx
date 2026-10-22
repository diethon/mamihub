import { LoadingIndicator } from '../common/LoadingIndicator';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, MapPin } from 'lucide-react';
import { addressesApi } from '../../api/addresses.api';
import { useDemo } from '../../context/DemoContext';
import type { ShippingAddress } from '../../types';
import { AddressForm } from './AddressForm';
import { AddressCard } from './AddressCard';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';

export function SavedAddresses({ checkout = false }: { checkout?: boolean }) {
  const { user, state, selectAddress } = useDemo();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<ShippingAddress | 'new'>();
  const [deleting, setDeleting] = useState<string>();
  const query = useQuery({ queryKey: ['addresses', user?.id], queryFn: addressesApi.list, enabled: Boolean(user) });
  const mutation = useMutation({ mutationFn: async ({ id, remove }: { id: string; remove: boolean }) => remove ? addressesApi.remove(id) : addressesApi.makeDefault(id), onSuccess: () => { setDeleting(undefined); void queryClient.invalidateQueries({ queryKey: ['addresses'] }); }, onError: (e: Error) => toast.error(e.message) });
  if (query.isPending) return <LoadingIndicator inline label="Đang tải địa chỉ..." className="rounded-2xl bg-white p-6" />;
  if (query.isError) return <div role="alert" className="rounded-2xl border border-border bg-white p-6 space-y-3"><p>{query.error.message}</p><Button variant="outline" onClick={() => { void query.refetch(); }}>Thử lại</Button></div>;
  const form = <AddressForm key={editing === 'new' ? 'new' : editing?.id ?? 'empty'} address={editing !== 'new' ? editing : undefined} recipientName={user?.name} onCancel={() => setEditing(undefined)} onSaved={address => { setEditing(undefined); selectAddress?.(address.id); void queryClient.invalidateQueries({ queryKey: ['addresses'] }); toast.success('Đã lưu địa chỉ.'); }} />;
  return <section className="space-y-5 min-w-0" aria-label="Địa chỉ đã lưu">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className={checkout ? 'text-lg font-semibold' : 'font-display text-3xl font-bold'}>{checkout ? 'Địa chỉ nhận hàng' : 'Sổ địa chỉ'}</h2>{!checkout && <p className="mt-1 text-sm text-secondary">Quản lý địa chỉ nhận hàng của bạn.</p>}</div><Button variant={checkout ? 'outline' : 'default'} onClick={() => setEditing('new')} className="rounded-xl"><Plus size={18} />Thêm địa chỉ</Button></div>
    <div className="space-y-4">{query.data.map(address => <AddressCard key={address.id} address={address} selected={checkout && state.address.id === address.id} onSelect={checkout ? () => selectAddress?.(address.id) : undefined} onEdit={() => setEditing(address)} onDelete={() => setDeleting(address.id)} onSetDefault={() => mutation.mutate({ id: address.id, remove: false })} disabled={mutation.isPending}>
      {deleting === address.id && <div role="alert" className="mt-4 rounded-xl bg-surface-container-low p-3 text-sm"><p className="mb-3">Xóa địa chỉ này?</p><Button size="sm" variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate({ id: address.id, remove: true })}>Xác nhận xóa</Button> <Button size="sm" variant="ghost" onClick={() => setDeleting(undefined)}>Hủy</Button></div>}
    </AddressCard>)}</div>
    {!query.data.length && <div role="status" className="rounded-2xl border border-border bg-white p-8 text-center"><MapPin className="mx-auto mb-4 text-primary" size={32} /><h3 className="text-lg font-semibold">Bạn chưa có địa chỉ nhận hàng</h3><p className="mt-2 text-sm text-secondary">Thêm địa chỉ để tiếp tục đặt hàng trên MamiHub.</p></div>}
    {checkout && !query.data.length && !editing && form}
    <Dialog open={Boolean(editing)} onOpenChange={open => { if (!open) setEditing(undefined); }}><DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl sm:max-w-xl"><DialogHeader><DialogTitle>{editing === 'new' ? 'Thêm địa chỉ' : 'Sửa địa chỉ'}</DialogTitle><DialogDescription>Thông tin này chỉ dùng để nhận hàng.</DialogDescription></DialogHeader>{editing && form}</DialogContent></Dialog>
  </section>;
}