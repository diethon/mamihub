import { LoadingMark } from '../common/LoadingIndicator';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Truck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { marketplace } from '../../api/marketplace.api';
import { ApiError } from '../../api/client';
import { useDemo } from '../../context/DemoContext';
import type { OrderStatus } from '../../types/order';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';

export interface SellerOrderShippingActionProps {
  orderId: string;
  status?: OrderStatus;
  sellerId?: string;
  disabled?: boolean;
  onSuccess?: () => void;
  onError?: (error: Error) => void;
  className?: string;
  buttonVariant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link';
  buttonSize?: 'default' | 'xs' | 'sm' | 'lg' | 'icon';
  label?: string;
}

export function SellerOrderShippingAction({
  orderId,
  status,
  sellerId,
  disabled = false,
  onSuccess,
  onError,
  className,
  buttonVariant = 'default',
  buttonSize = 'default',
  label = 'Đã gửi hàng',
}: SellerOrderShippingActionProps) {
  const [open, setOpen] = useState(false);
  const { user } = useDemo();
  const queryClient = useQueryClient();

  const isCurrentSeller = !sellerId || !user?.id || user.id === sellerId;
  const isPreparing = status === undefined || status === 'PREPARING';
  const canShip = isCurrentSeller && isPreparing && !disabled;

  const shipMutation = useMutation({
    mutationFn: () => marketplace.sellerOrderAction(orderId, 'SHIP'),
    onSuccess: async () => {
      await Promise.all([
        'seller-orders',
        'order',
        'orders',
        'own-products',
        'products',
        'product',
        'favorites',
        'cart',
      ].map(key => queryClient.invalidateQueries({ queryKey: [key] })));

      toast.success('Đã cập nhật trạng thái: Đang giao hàng.');
      setOpen(false);
      onSuccess?.();
    },
    onError: async (error: Error) => {
      const isConflict =
        (error instanceof ApiError && error.status === 409) ||
        (error as { status?: number }).status === 409;

      if (isConflict) {
        toast.error(
          'Đơn hàng đã thay đổi trạng thái (có thể đã được gửi hoặc người mua đã hủy trước đó). Vui lòng làm mới trang.'
        );
        // Refresh cache to reflect latest authoritative state
        await queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
        await queryClient.invalidateQueries({ queryKey: ['order', orderId] });
        setOpen(false);
      } else {
        toast.error(error.message || 'Không thể cập nhật trạng thái gửi hàng. Vui lòng thử lại.');
      }

      onError?.(error);
    },
  });

  const handleConfirmShip = () => {
    shipMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={buttonVariant}
          size={buttonSize}
          disabled={!canShip || shipMutation.isPending}
          className={className}
          title={
            !isCurrentSeller
              ? 'Chỉ người bán của nhóm hàng này mới có quyền cập nhật.'
              : !isPreparing
                ? 'Chỉ có thể gửi hàng khi đơn đang ở trạng thái chuẩn bị.'
                : undefined
          }
        >
          <Truck className="size-4" />
          <span>{label}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary">
            <Truck className="size-5" />
            <span>Xác nhận đã gửi hàng</span>
          </DialogTitle>
          <DialogDescription>
            Đơn hàng #{orderId}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2 text-sm text-foreground">
          <p className="font-medium text-foreground">
            Vui lòng xác nhận bạn đã đóng gói cẩn thận và bàn giao kiện hàng cho đơn vị vận chuyển hoặc trực tiếp cho người mua.
          </p>

          <div className="rounded-xl border border-border bg-slate-50/70 p-3.5 space-y-2 text-xs text-secondary dark:bg-slate-900/40">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Trạng thái đơn hàng sẽ chuyển từ <strong>Đang chuẩn bị (PREPARING)</strong> sang <strong>Đang giao hàng (SHIPPING)</strong>.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Không bắt buộc nhập mã vận đơn. Hệ thống không yêu cầu tích hợp đơn vị vận chuyển bên ngoài.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <AlertCircle className="size-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Hệ thống <strong>không</strong> tự động đánh dấu đã thu tiền COD hay trạng thái thanh toán (PAID) tại bước này.
              </span>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            disabled={shipMutation.isPending}
            onClick={() => setOpen(false)}
          >
            Hủy bỏ
          </Button>
          <Button
            type="button"
            disabled={shipMutation.isPending}
            onClick={handleConfirmShip}
            className="gap-2"
          >
            {shipMutation.isPending ? (
              <>
                <LoadingMark className="size-4 " />
                <span>Đang xử lý…</span>
              </>
            ) : (
              <>
                <Truck className="size-4" />
                <span>Xác nhận đã gửi hàng</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
