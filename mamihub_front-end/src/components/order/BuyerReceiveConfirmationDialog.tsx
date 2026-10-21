import { LoadingMark } from '../common/LoadingIndicator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { AlertTriangle, Headphones, Info, PackageCheck } from 'lucide-react';

export interface BuyerReceiveConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  sellerId?: string;
  sellerName?: string;
  itemsSummary?: string;
  actionType: 'accept' | 'reject';
  onConfirm: () => Promise<void> | void;
  isPending: boolean;
}

export function BuyerReceiveConfirmationDialog({
  open,
  onOpenChange,
  sellerName,
  itemsSummary,
  actionType,
  onConfirm,
  isPending,
}: BuyerReceiveConfirmationDialogProps) {
  const isAccept = actionType === 'accept';

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!isPending) onOpenChange(next); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            {isAccept ? (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <PackageCheck className="h-5 w-5" />
              </div>
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
            )}
            <div>
              <DialogTitle>
                {isAccept ? 'Xác nhận đã nhận hàng' : 'Từ chối nhận hàng'}
              </DialogTitle>
              <DialogDescription>
                {isAccept
                  ? 'Xác nhận kiểm tra thực tế giữa Người mua và Người bán'
                  : 'Ghi nhận từ chối nhận kiện hàng do hư hỏng hoặc sai thông tin'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-sm">
          {/* Thông tin nhóm hàng */}
          <div className="rounded-xl border border-border bg-surface-container-low p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-secondary">
              <span>Nhóm người bán:</span>
              <span className="font-medium text-foreground">{sellerName ?? 'Người bán'}</span>
            </div>
            {itemsSummary && (
              <div className="text-xs text-secondary">
                <span>Sản phẩm: </span>
                <span className="font-medium text-foreground">{itemsSummary}</span>
              </div>
            )}
          </div>

          {isAccept ? (
            /* Hướng dẫn khi Đã nhận hàng */
            <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-blue-950">
              <div className="flex items-start gap-2.5 font-medium">
                <Info className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
                <span>Lưu ý quan trọng về xác nhận nhận hàng:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1.5 text-xs leading-relaxed text-blue-900">
                <li>
                  <strong>Xác nhận thực nhận:</strong> Đây là bước xác nhận thực nhận kiện hàng giữa hai bên sau khi bạn đã nhận bưu phẩm và kiểm tra đúng sản phẩm.
                </li>
                <li>
                  <strong>Không phải biên lai thanh toán COD tự động:</strong> Thao tác này <u>KHÔNG</u> phải là biên lai thanh toán tự động và hệ thống không tự động trừ tiền hay quyết toán hóa đơn. Nếu bạn sử dụng hình thức COD, việc thanh toán diễn ra trực tiếp với người giao hàng.
                </li>
                <li>
                  <strong>Không giả định đã thanh toán:</strong> Xác nhận này chỉ ghi nhận trạng thái giao nhận thành công giữa người mua và người bán, không mặc định hay thay thế cho việc xác thực thanh toán tiền mặt.
                </li>
              </ul>
            </div>
          ) : (
            /* Hướng dẫn khi Từ chối nhận */
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-amber-950 space-y-2">
                <div className="flex items-start gap-2 font-medium">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>Chỉ từ chối nhận nếu hàng hỏng hoặc sai hàng:</span>
                </div>
                <p className="text-xs leading-relaxed text-amber-900 pl-6">
                  Bạn chỉ nên từ chối nhận nếu sản phẩm bị hư hỏng, bể vỡ khi vận chuyển, không đúng mẫu mã hoặc sai khác nghiêm trọng so với mô tả. Kiện hàng sẽ được hoàn trả cho người bán để kiểm tra lại.
                </p>
                <p className="text-xs text-amber-800 pl-6">
                  Hệ thống không thực hiện hoàn tiền tự động; việc hoàn trả tiền (nếu có) sẽ theo quy trình xử lý của nền tảng.
                </p>
              </div>

              {/* Hướng dẫn liên hệ hỗ trợ */}
              <div className="rounded-xl border border-border bg-surface-container-low p-4 space-y-2">
                <div className="flex items-center gap-2 font-medium text-foreground">
                  <Headphones className="h-4 w-4 text-primary" />
                  <span>Hướng dẫn liên hệ hỗ trợ khi gặp sự cố:</span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  Nếu bạn gặp tranh chấp với người bán hoặc cần sự can thiệp từ ban quản trị, vui lòng liên hệ ngay với chúng tôi:
                </p>
                <div className="rounded-lg bg-white p-3 text-xs space-y-1 border border-border">
                  <div className="flex justify-between">
                    <span className="text-secondary">Tổng đài hỗ trợ:</span>
                    <strong className="text-primary font-semibold">1900 6868</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary">Email hỗ trợ:</span>
                    <strong className="text-foreground">support@mamihub.vn</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary">Thời gian làm việc:</span>
                    <span className="text-secondary">8:00 - 21:00 hàng ngày</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Quay lại
          </Button>
          <Button
            type="button"
            variant={isAccept ? 'default' : 'destructive'}
            onClick={onConfirm}
            disabled={isPending}
            aria-busy={isPending}
          >
            {isPending && <LoadingMark className="mr-2 h-4 w-4 " />}
            {isPending
              ? 'Đang xử lý...'
              : isAccept
                ? 'Xác nhận đã nhận hàng'
                : 'Xác nhận từ chối nhận'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
