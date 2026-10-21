import { LoadingMark } from '../common/LoadingIndicator';
import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, XCircle, AlertTriangle, Package } from 'lucide-react';
import { marketplace } from '../../api/marketplace.api';
import { ApiError } from '../../api/client';
import { formatCurrency } from '../../utils/formatCurrency';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import type { OrderStatus, SellerOrderAction } from '../../types/order';

export interface SellerOrderAcceptanceItem {
  productId: string;
  productName?: string;
  image?: string;
  quantity: number;
  unitPrice: number;
}

export interface SellerOrderAcceptanceOrder {
  id: string;
  status: OrderStatus;
  items: SellerOrderAcceptanceItem[];
  total?: number;
  subtotal?: number;
  shipping?: number;
  discountAmount?: number;
}

export interface SellerOrderAcceptanceActionProps {
  /** Toàn bộ thông tin nhóm đơn hàng của seller */
  order?: SellerOrderAcceptanceOrder;
  /** Hoặc truyền ID đơn hàng trực tiếp */
  orderId?: string;
  /** Trạng thái hiện tại của nhóm hàng */
  status?: OrderStatus;
  /** Danh sách sản phẩm trong nhóm hàng */
  items?: SellerOrderAcceptanceItem[];
  /** Tổng tiền COD cần thu */
  total?: number;
  /** Tiền tạm tính */
  subtotal?: number;
  /** Phí vận chuyển */
  shipping?: number;
  /** Số tiền giảm giá */
  discountAmount?: number;
  /** Disable toàn bộ action */
  disabled?: boolean;
  /** Callback sau khi cập nhật thành công */
  onSuccess?: () => void;
  /** Callback kèm theo loại action đã thực hiện */
  onActionSuccess?: (action: 'ACCEPT' | 'REJECT') => void;
  /** Tuỳ biến class bọc ngoài */
  className?: string;
}

function parseApiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return 'Bạn không có quyền thực hiện thao tác này trên nhóm hàng (Lỗi 403: Không có quyền truy cập).';
    }
    if (error.status === 409) {
      if (error.message && error.message !== 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.') {
        return `Xung đột trạng thái đơn hàng (409): ${error.message}`;
      }
      return 'Xung đột trạng thái: Đơn hàng đã thay đổi trạng thái hoặc đã bị hủy trước đó. Vui lòng tải lại trang để xem trạng thái mới nhất (Lỗi 409).';
    }
    return error.message || 'Thao tác không thành công. Vui lòng thử lại.';
  }

  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status?: number }).status;
    if (status === 403) {
      return 'Bạn không có quyền thực hiện thao tác này trên nhóm hàng (Lỗi 403: Không có quyền truy cập).';
    }
    if (status === 409) {
      const msg = 'message' in error && typeof (error as { message?: unknown }).message === 'string'
        ? (error as { message: string }).message
        : '';
      return msg
        ? `Xung đột trạng thái đơn hàng (409): ${msg}`
        : 'Xung đột trạng thái: Đơn hàng đã thay đổi trạng thái hoặc đã bị hủy trước đó. Vui lòng tải lại trang (Lỗi 409).';
    }
  }

  if (error instanceof Error) {
    if (error.message.includes('403')) {
      return 'Bạn không có quyền thực hiện thao tác này trên nhóm hàng (Lỗi 403: Không có quyền truy cập).';
    }
    if (error.message.includes('409')) {
      return `Xung đột trạng thái đơn hàng (409): ${error.message}`;
    }
    return error.message;
  }

  return 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.';
}

export function SellerOrderAcceptanceAction({
  order,
  orderId,
  status,
  items,
  total,
  subtotal,
  shipping,
  discountAmount,
  disabled = false,
  onSuccess,
  onActionSuccess,
  className,
}: SellerOrderAcceptanceActionProps) {
  const queryClient = useQueryClient();

  // Dialog state
  const [activeDialog, setActiveDialog] = useState<'ACCEPT' | 'REJECT' | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  // Merge order object with individual props
  const resolvedOrderId = order?.id ?? orderId ?? '';
  const resolvedStatus: OrderStatus = order?.status ?? status ?? 'PROCESSING';
  const resolvedItems: SellerOrderAcceptanceItem[] = order?.items ?? items ?? [];
  const resolvedSubtotal =
    order?.subtotal ??
    subtotal ??
    resolvedItems.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  const resolvedShipping = order?.shipping ?? shipping ?? 0;
  const resolvedDiscount = order?.discountAmount ?? discountAmount ?? 0;
  const resolvedTotal =
    order?.total ??
    total ??
    Math.max(0, resolvedSubtotal + resolvedShipping - resolvedDiscount);

  // Mutation gọi API cập nhật action
  const mutation = useMutation({
    mutationFn: async (action: SellerOrderAction) => {
      if (!resolvedOrderId) {
        throw new Error('Thiếu mã đơn hàng để thực hiện thao tác.');
      }
      return await marketplace.sellerOrderAction(resolvedOrderId, action);
    },
    onSuccess: async (_, action) => {
      // Invalidate các query liên quan để đồng bộ authoritative state
      await Promise.all([
        'seller-orders',
        'order',
        'orders',
        'own-products',
        'products',
        'product',
        'cart',
        'favorites',
      ].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));

      const successMsg =
        action === 'ACCEPT'
          ? 'Đã xác nhận đơn hàng thành công! Đơn chuyển sang "Đang chuẩn bị hàng".'
          : 'Đã từ chối đơn hàng thành công! Toàn bộ số lượng đã được tự động hoàn về kho.';
      toast.success(successMsg);

      // Đóng dialog sau khi backend phản hồi thành công
      setActiveDialog(null);
      setDialogError(null);

      // Gọi callbacks
      if (action === 'ACCEPT' || action === 'REJECT') {
        onActionSuccess?.(action);
      }
      onSuccess?.();
    },
    onError: (err) => {
      const friendlyMessage = parseApiErrorMessage(err);
      setDialogError(friendlyMessage);
      toast.error(friendlyMessage);

      // Nếu gặp xung đột trạng thái (409) hoặc 403, tự động làm mới danh sách đơn
      if (err instanceof ApiError && (err.status === 409 || err.status === 403)) {
        void queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
      }
    },
  });

  const handleOpenDialog = useCallback((action: 'ACCEPT' | 'REJECT') => {
    setDialogError(null);
    setActiveDialog(action);
  }, []);

  const handleCloseDialog = useCallback(() => {
    if (mutation.isPending) return;
    setActiveDialog(null);
    setDialogError(null);
  }, [mutation.isPending]);

  const handleConfirmAction = useCallback(
    (action: 'ACCEPT' | 'REJECT') => {
      if (mutation.isPending || !resolvedOrderId) return;
      setDialogError(null);
      mutation.mutate(action);
    },
    [mutation, resolvedOrderId],
  );

  const canAccept = resolvedStatus === 'PROCESSING';
  const canReject = resolvedStatus === 'PROCESSING' || resolvedStatus === 'PREPARING';

  if (!canAccept && !canReject) {
    return null;
  }

  const isAcceptLoading = mutation.isPending && mutation.variables === 'ACCEPT';
  const isRejectLoading = mutation.isPending && mutation.variables === 'REJECT';
  const isAnyLoading = mutation.isPending;

  return (
    <>
      <div className={`flex flex-wrap items-center gap-3 ${className ?? ''}`}>
        {canAccept && (
          <Button
            type="button"
            disabled={disabled || isAnyLoading}
            onClick={() => handleOpenDialog('ACCEPT')}
            className="bg-action text-primary-foreground hover:bg-action-hover active:bg-action-hover gap-1.5 shadow-sm"
          >
            {isAcceptLoading ? (
              <>
                <LoadingMark className="size-4 " aria-hidden="true" />
                <span>Đang xử lý...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>Xác nhận đơn</span>
              </>
            )}
          </Button>
        )}

        {canReject && (
          <Button
            type="button"
            variant="outline"
            disabled={disabled || isAnyLoading}
            onClick={() => handleOpenDialog('REJECT')}
            className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive gap-1.5"
          >
            {isRejectLoading ? (
              <>
                <LoadingMark className="size-4 " aria-hidden="true" />
                <span>Đang từ chối...</span>
              </>
            ) : (
              <>
                <XCircle className="size-4" aria-hidden="true" />
                <span>Từ chối và hoàn kho</span>
              </>
            )}
          </Button>
        )}
      </div>

      {/* Confirmation Dialog cho Xác nhận nhận đơn (ACCEPT) */}
      <Dialog
        open={activeDialog === 'ACCEPT'}
        onOpenChange={(open) => {
          if (!open) handleCloseDialog();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary font-display">
              <CheckCircle2 className="size-5 text-emerald-600" aria-hidden="true" />
              <span>Xác nhận nhận đơn hàng</span>
            </DialogTitle>
            <DialogDescription className="text-secondary text-sm">
              Đơn hàng sẽ chuyển sang trạng thái <strong>Đang chuẩn bị hàng (PREPARING)</strong>.
              Vui lòng kiểm tra snapshot sản phẩm và tổng tiền COD thu hộ trước khi tiếp nhận.
            </DialogDescription>
          </DialogHeader>

          {/* Alert thông báo nghiệp vụ */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 flex items-start gap-2.5">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-semibold">Chuyển trạng thái: PROCESSING → PREPARING</p>
              <p className="text-emerald-800 leading-relaxed">
                Người mua sẽ được thông báo bạn đã tiếp nhận đơn. Bạn cam kết chuẩn bị hàng hóa đúng
                chất lượng và số lượng để bàn giao cho đơn vị vận chuyển.
              </p>
            </div>
          </div>

          {/* Snapshot nhóm hàng */}
          <div className="rounded-xl border border-border bg-surface-container-lowest/50 p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-secondary uppercase tracking-wider">
              <span>Sản phẩm nhóm hàng ({resolvedItems.length})</span>
              <span>Thành tiền</span>
            </div>

            <div className="divide-y divide-border/60 max-h-48 overflow-y-auto pr-1 space-y-2">
              {resolvedItems.map((item) => (
                <div key={item.productId} className="flex items-center gap-3 pt-2 first:pt-0">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.productName ?? 'Sản phẩm'}
                      className="size-11 rounded-lg object-cover border border-border shrink-0"
                    />
                  ) : (
                    <div className="size-11 rounded-lg bg-surface-container flex items-center justify-center text-secondary shrink-0 border border-border">
                      <Package className="size-5" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm text-foreground line-clamp-1">
                      {item.productName ?? item.productId}
                    </p>
                    <p className="text-xs text-secondary mt-0.5">
                      Số lượng: <span className="font-semibold text-foreground">{item.quantity}</span>{' '}
                      × {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-foreground">
                      {formatCurrency(item.quantity * item.unitPrice)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Chi tiết tài chính snapshot */}
            <div className="border-t border-border pt-2.5 space-y-1 text-xs">
              <div className="flex justify-between text-secondary">
                <span>Tạm tính tiền hàng:</span>
                <span>{formatCurrency(resolvedSubtotal)}</span>
              </div>
              {resolvedShipping > 0 && (
                <div className="flex justify-between text-secondary">
                  <span>Phí vận chuyển:</span>
                  <span>{formatCurrency(resolvedShipping)}</span>
                </div>
              )}
              {resolvedDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Giảm giá:</span>
                  <span>-{formatCurrency(resolvedDiscount)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between pt-1.5 border-t border-dashed border-border/80 text-sm font-bold text-foreground">
                <span>Tổng tiền COD thu hộ:</span>
                <span className="text-base text-action font-extrabold">
                  {formatCurrency(resolvedTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Lỗi hiển thị nếu có */}
          {dialogError && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2.5"
            >
              <AlertTriangle className="size-4 shrink-0 text-destructive mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">Thao tác không thành công</p>
                <p className="mt-0.5 break-words leading-relaxed">{dialogError}</p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isAnyLoading}
              onClick={handleCloseDialog}
            >
              Xem lại
            </Button>
            <Button
              type="button"
              disabled={isAnyLoading}
              onClick={() => handleConfirmAction('ACCEPT')}
              className="bg-action text-primary-foreground hover:bg-action-hover gap-1.5"
            >
              {isAcceptLoading ? (
                <>
                  <LoadingMark className="size-4 " aria-hidden="true" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  <span>Xác nhận tiếp nhận đơn</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog cho Từ chối đơn và hoàn kho (REJECT) */}
      <Dialog
        open={activeDialog === 'REJECT'}
        onOpenChange={(open) => {
          if (!open) handleCloseDialog();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive font-display">
              <AlertTriangle className="size-5 text-destructive" aria-hidden="true" />
              <span>Từ chối đơn hàng & Hoàn kho</span>
            </DialogTitle>
            <DialogDescription className="text-secondary text-sm">
              Đơn hàng sẽ chuyển sang trạng thái <strong>Đã hủy (CANCELLED)</strong> và hoàn trả số
              lượng về kho.
            </DialogDescription>
          </DialogHeader>

          {/* Cảnh báo nghiêm trọng */}
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2.5">
            <AlertTriangle className="size-4 shrink-0 text-destructive mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Cảnh báo: Hành động này không thể hoàn tác</p>
              <p className="leading-relaxed text-destructive/90">
                • Trạng thái nhóm hàng sẽ chuyển thành <strong>Đã hủy (CANCELLED)</strong>.
                <br />• Toàn bộ số lượng tồn kho (
                <strong>
                  {resolvedItems.reduce((acc, i) => acc + i.quantity, 0)} sản phẩm
                </strong>
                ) sẽ được <strong>tự động hoàn trả về kho hàng</strong> của bạn.
                <br />• Khách hàng sẽ nhận được thông báo hủy đơn và lý do từ chối.
              </p>
            </div>
          </div>

          {/* Snapshot hàng hóa cần hoàn kho */}
          <div className="rounded-xl border border-border bg-surface-container-lowest/50 p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-secondary uppercase tracking-wider">
              <span>Sản phẩm hoàn kho ({resolvedItems.length})</span>
              <span>SL hoàn trả</span>
            </div>

            <div className="divide-y divide-border/60 max-h-48 overflow-y-auto pr-1 space-y-2">
              {resolvedItems.map((item) => (
                <div key={item.productId} className="flex items-center gap-3 pt-2 first:pt-0">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.productName ?? 'Sản phẩm'}
                      className="size-11 rounded-lg object-cover border border-border shrink-0"
                    />
                  ) : (
                    <div className="size-11 rounded-lg bg-surface-container flex items-center justify-center text-secondary shrink-0 border border-border">
                      <Package className="size-5" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm text-foreground line-clamp-1">
                      {item.productName ?? item.productId}
                    </p>
                    <p className="text-xs text-secondary mt-0.5">
                      Đơn giá: {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                      +{item.quantity} vào kho
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Chi tiết COD hủy */}
            <div className="border-t border-border pt-2.5 space-y-1 text-xs">
              <div className="flex items-baseline justify-between text-sm font-bold text-foreground">
                <span className="text-destructive">Tổng COD hủy bỏ:</span>
                <span className="text-base text-destructive font-extrabold line-through">
                  {formatCurrency(resolvedTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Lỗi hiển thị nếu có */}
          {dialogError && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2.5"
            >
              <AlertTriangle className="size-4 shrink-0 text-destructive mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">Thao tác không thành công</p>
                <p className="mt-0.5 break-words leading-relaxed">{dialogError}</p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isAnyLoading}
              onClick={handleCloseDialog}
            >
              Giữ đơn / Đóng
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isAnyLoading}
              onClick={() => handleConfirmAction('REJECT')}
              className="gap-1.5"
            >
              {isRejectLoading ? (
                <>
                  <LoadingMark className="size-4 " aria-hidden="true" />
                  <span>Đang từ chối...</span>
                </>
              ) : (
                <>
                  <XCircle className="size-4" aria-hidden="true" />
                  <span>Xác nhận từ chối & Hoàn kho</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
