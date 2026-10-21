import { LoadingMark } from '../common/LoadingIndicator';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PackageCheck, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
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

export interface SellerOrderReturnActionProps {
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

export function SellerOrderReturnAction({
  orderId,
  status,
  sellerId,
  disabled = false,
  onSuccess,
  onError,
  className,
  buttonVariant = 'default',
  buttonSize = 'default',
  label = 'Đã nhận lại và kiểm tra hàng · Hoàn kho',
}: SellerOrderReturnActionProps) {
  const [open, setOpen] = useState(false);
  const { user } = useDemo();
  const queryClient = useQueryClient();

  const isCurrentSeller = !sellerId || !user?.id || user.id === sellerId;
  const isReturnRequested = status === undefined || status === 'RETURN_REQUESTED';
  const canReceiveReturn = isCurrentSeller && isReturnRequested && !disabled;

  const returnMutation = useMutation({
    mutationFn: () => marketplace.sellerOrderAction(orderId, 'RECEIVE_RETURN'),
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

      toast.success('Đã nhận lại hàng và hoàn kho thành công.');
      setOpen(false);
      onSuccess?.();
    },
    onError: async (error: Error) => {
      const isConflict =
        (error instanceof ApiError && error.status === 409) ||
        (error as { status?: number }).status === 409;

      if (isConflict) {
        toast.error(
          'Đơn hàng đã thay đổi trạng thái hoặc đã được hoàn kho trước đó. Vui lòng làm mới trang.'
        );
        await queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
        await queryClient.invalidateQueries({ queryKey: ['order', orderId] });
        setOpen(false);
      } else {
        toast.error(error.message || 'Không thể xác nhận hoàn kho. Vui lòng thử lại.');
      }

      onError?.(error);
    },
  });

  const handleConfirmReturn = () => {
    returnMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={buttonVariant}
          size={buttonSize}
          disabled={!canReceiveReturn || returnMutation.isPending}
          className={className}
          title={
            !isCurrentSeller
              ? 'Chỉ người bán của nhóm hàng này mới có quyền cập nhật.'
              : !isReturnRequested
                ? 'Chỉ có thể hoàn kho khi đơn có yêu cầu trả hàng.'
                : undefined
          }
        >
          <RotateCcw className="size-4" />
          <span>{label}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary">
            <PackageCheck className="size-5" />
            <span>Xác nhận nhận lại hàng & Hoàn kho</span>
          </DialogTitle>
          <DialogDescription>
            Đơn hàng #{orderId}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2 text-sm text-foreground">
          <p className="font-medium text-foreground">
            Chỉ xác nhận hoàn kho sau khi hàng đã thực tế quay lại và bạn đã kiểm tra sản phẩm còn nguyên vẹn để tiếp tục bán.
          </p>

          <div className="rounded-xl border border-border bg-slate-50/70 p-3.5 space-y-2 text-xs text-secondary dark:bg-slate-900/40">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Sản phẩm trong nhóm hàng này sẽ được <strong>tự động cộng lại số lượng tồn kho</strong> để người mua khác có thể tiếp tục đặt.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Nhóm hàng hoàn tất quá trình trả hàng và chuyển sang trạng thái kết thúc (CANCELLED).
              </span>
            </div>
            <div className="flex items-start gap-2">
              <AlertCircle className="size-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Thao tác này <strong>không</strong> tạo bất kỳ trạng thái đã thanh toán (PAID) hay đánh dấu đã thu tiền COD.
              </span>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            disabled={returnMutation.isPending}
            onClick={() => setOpen(false)}
          >
            Hủy bỏ
          </Button>
          <Button
            type="button"
            disabled={returnMutation.isPending}
            onClick={handleConfirmReturn}
            className="gap-2"
          >
            {returnMutation.isPending ? (
              <>
                <LoadingMark className="size-4 " />
                <span>Đang xử lý…</span>
              </>
            ) : (
              <>
                <PackageCheck className="size-4" />
                <span>Xác nhận nhận hàng & Hoàn kho</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
