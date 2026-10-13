import React from 'react';
import type { PurchaseRequest } from '../types';
import { Check, X, Clock, AlertTriangle } from 'lucide-react';

interface TimelineStatusProps {
  request: PurchaseRequest;
  className?: string;
}

export const TimelineStatus: React.FC<TimelineStatusProps> = ({ request, className = '' }) => {
  const isTerminal = ['REJECTED', 'CANCELLED', 'EXPIRED'].includes(request.status);

  // Steps for active/normal flow
  const steps = [
    {
      title: 'Tạo yêu cầu',
      desc: 'Người mua gửi cam kết mua',
      completed: true,
      current: false,
    },
    {
      title: 'Báo giá',
      desc: request.quoteRevision > 0 ? `Đã có báo giá (#${request.quoteRevision})` : 'Chờ người bán',
      completed: request.quoteRevision > 0,
      current: request.status === 'PENDING' && request.quoteRevision === 0,
    },
    {
      title: 'Xác nhận điều khoản',
      desc: request.buyerConfirmed ? 'Người mua đã đồng ý' : 'Chờ người mua xác nhận',
      completed: request.buyerConfirmed,
      current: request.status === 'PENDING' && request.quoteRevision > 0 && !request.buyerConfirmed,
    },
    {
      title: 'Chấp nhận & Khởi tạo đơn',
      desc: request.status === 'ACCEPTED' ? 'Đã hoàn tất' : 'Chờ duyệt cuối (PR-3A.2)',
      completed: request.status === 'ACCEPTED',
      current: request.status === 'PENDING' && request.buyerConfirmed,
    },
  ];

  if (isTerminal) {
    let message = '';
    let icon = <AlertTriangle className="w-5 h-5 text-red-500" />;
    let bg = 'bg-red-50 border-red-200 text-red-900';

    if (request.status === 'REJECTED') {
      message = 'Yêu cầu mua hàng đã bị người bán từ chối.';
      icon = <X className="w-5 h-5 text-red-600" />;
    } else if (request.status === 'CANCELLED') {
      message = 'Người mua đã chủ động hủy yêu cầu mua hàng.';
      icon = <X className="w-5 h-5 text-slate-600" />;
      bg = 'bg-slate-50 border-slate-200 text-slate-800';
    } else if (request.status === 'EXPIRED') {
      message = 'Yêu cầu đã quá hạn thời gian hiệu lực (48 giờ) và tự động đóng.';
      icon = <Clock className="w-5 h-5 text-amber-600" />;
      bg = 'bg-amber-50 border-amber-200 text-amber-800';
    }

    return (
      <div className={`rounded-xl border p-4 ${bg} flex items-center gap-3 ${className}`}>
        {icon}
        <div className="text-xs sm:text-sm font-medium">{message}</div>
      </div>
    );
  }

  return (
    <div className={`p-4 bg-white rounded-xl border border-slate-200 ${className}`}>
      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
        Tiến trình thương lượng giao dịch (Model B)
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 relative">
        {steps.map((step, idx) => {
          let circleBg = 'bg-slate-100 text-slate-400 border-slate-300';
          let textColor = 'text-slate-400';

          if (step.completed) {
            circleBg = 'bg-emerald-500 text-white border-emerald-500';
            textColor = 'text-slate-900';
          } else if (step.current) {
            circleBg = 'bg-[#c7446b] text-white border-[#c7446b] ring-4 ring-pink-100';
            textColor = 'text-[#c7446b] font-semibold';
          }

          return (
            <div key={idx} className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2">
              <div
                className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-semibold shrink-0 transition-colors ${circleBg}`}
              >
                {step.completed ? <Check className="w-4 h-4" /> : idx + 1}
              </div>
              <div className="sm:mt-1">
                <p className={`text-xs ${textColor}`}>{step.title}</p>
                <p className="text-[11px] text-slate-500">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
