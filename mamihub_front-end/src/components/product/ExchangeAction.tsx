import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDemo } from '../../context/DemoContext';
import { management } from '../../api/management.api';
import { Button } from '../ui/button';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
export function ExchangeAction({ productId, ownerId }: { productId: string; ownerId: string }) {
  const { user, requireSession } = useDemo();
  const client = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({ mutationFn: () => management.requestItem(productId), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['exchanges'] }); toast.success('Đã gửi yêu cầu nhận đồ.'); navigate('/exchanges'); }, onError: error => { toast.error(error.message); } });
  return <Button className="w-full h-12 rounded-xl" disabled={mutation.isPending || user?.id === ownerId} onClick={() => { if (requireSession()) mutation.mutate(); }}>{mutation.isPending ? 'Đang gửi...' : user?.id === ownerId ? 'Tin cho tặng của bạn' : 'Gửi yêu cầu nhận đồ 0đ'}</Button>;
}
