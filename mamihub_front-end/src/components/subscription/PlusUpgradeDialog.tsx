import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { marketplace, type PlusPaymentInfo } from '../../api/marketplace.api';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Sparkles, Copy, Check, ShieldCheck } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

interface PlusUpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function PlusUpgradeDialog({ open, onOpenChange, onSuccess }: PlusUpgradeDialogProps) {
  const [loading, setLoading] = useState(false);
  const [payment, setPayment] = useState<PlusPaymentInfo | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) {
      setPayment(null);
      return;
    }

    let isMounted = true;
    setLoading(true);

    marketplace.registerPlus()
      .then((res) => {
        if (isMounted) setPayment(res);
      })
      .catch((err) => {
        if (isMounted) {
          toast.error(err instanceof Error ? err.message : 'Không thể khởi tạo thanh toán SePay');
          onOpenChange(false);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [open, onOpenChange]);

  // Polling trạng thái thanh toán tự động qua SePay
  useEffect(() => {
    if (!payment?.paymentId || !open || payment.status === 'PAID') return;

    const timer = setInterval(async () => {
      try {
        const res = await marketplace.getPlusPaymentStatus(payment.paymentId);
        if (res.status === 'PAID') {
          clearInterval(timer);
          toast.success('🎉 Nâng cấp Gói Plus thành công! Bạn có thể đăng tối đa 20 tin.');
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['listing-quota'] }),
            queryClient.invalidateQueries({ queryKey: ['own-products'] }),
            queryClient.invalidateQueries({ queryKey: ['products'] }),
          ]);
          onOpenChange(false);
          onSuccess?.();
        }
      } catch {
        // bỏ qua lỗi polling mạng
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [payment?.paymentId, payment?.status, open, queryClient, onOpenChange, onSuccess]);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success(`Đã sao chép ${field}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6 rounded-3xl bg-white border border-border shadow-xl">
        <DialogHeader className="text-center sm:text-center pb-2">
          <div className="w-12 h-12 mx-auto mb-2 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shadow-xs">
            <Sparkles className="size-6 text-amber-600" />
          </div>
          <DialogTitle className="text-2xl font-bold text-gray-900">
            Nâng cấp Gói Plus (49k/tháng)
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-600 pt-1">
            Mở rộng giới hạn lên 20 tin đăng cùng 3 ngày ân hạn và tự động mở lại các tin bị khóa.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3">
            <div className="size-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-500">Đang tạo mã QR thanh toán SePay...</p>
          </div>
        ) : payment ? (
          <div className="space-y-4 pt-1">
            {/* Mã QR SePay VietQR */}
            <div className="flex flex-col items-center justify-center p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="relative p-2 bg-white rounded-xl shadow-xs border border-slate-200">
                <img
                  src={payment.qrUrl}
                  alt={`SePay VietQR ${payment.paymentCode}`}
                  className="w-48 h-48 object-contain"
                />
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs text-emerald-700 font-medium">
                <ShieldCheck className="size-4" />
                <span>Quét bằng mọi ứng dụng Ngân hàng hoặc Ví MoMo</span>
              </div>
            </div>

            {/* Chi tiết thanh toán */}
            <div className="space-y-2 text-xs bg-gray-50 p-3.5 rounded-2xl border border-gray-100">
              <div className="flex justify-between items-center py-1 border-b border-gray-200/60">
                <span className="text-gray-500">Ngân hàng:</span>
                <span className="font-semibold text-gray-800">{payment.bankName}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-gray-200/60">
                <span className="text-gray-500">Số tài khoản:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold font-mono text-gray-800">{payment.accountNo}</span>
                  <button
                    onClick={() => copyToClipboard(payment.accountNo, 'Số tài khoản')}
                    className="p-1 hover:bg-gray-200 rounded text-gray-500"
                    title="Sao chép"
                  >
                    {copiedField === 'Số tài khoản' ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-gray-200/60">
                <span className="text-gray-500">Chủ tài khoản:</span>
                <span className="font-semibold text-gray-800">{payment.accountName}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-gray-200/60">
                <span className="text-gray-500">Số tiền:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-amber-600 text-sm">{formatCurrency(payment.amount)}</span>
                  <button
                    onClick={() => copyToClipboard(String(payment.amount), 'Số tiền')}
                    className="p-1 hover:bg-gray-200 rounded text-gray-500"
                    title="Sao chép"
                  >
                    {copiedField === 'Số tiền' ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-500">Nội dung chuyển khoản:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold font-mono text-primary bg-primary/10 px-1.5 py-0.5 rounded text-xs">{payment.paymentCode}</span>
                  <button
                    onClick={() => copyToClipboard(payment.paymentCode, 'Nội dung CK')}
                    className="p-1 hover:bg-gray-200 rounded text-gray-500"
                    title="Sao chép"
                  >
                    {copiedField === 'Nội dung CK' ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-gray-500 text-center italic">
              ⚡ Hệ thống SePay sẽ tự động ghi nhận và kích hoạt ngay sau 2 - 5 giây nhận tiền.
            </p>

            <div className="flex flex-col gap-2 pt-2">
              <Button
                variant="outline"
                className="w-full h-10 rounded-xl text-xs text-gray-700 hover:bg-gray-100"
                onClick={() => onOpenChange(false)}
              >
                Đóng
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
