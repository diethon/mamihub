import React from 'react';
import { ShieldCheck, Info } from 'lucide-react';
import { CONTACT_POLICY_VERSION } from '../types';

interface ConsentDisclaimerProps {
  className?: string;
  variant?: 'compact' | 'full';
}

export const ConsentDisclaimer: React.FC<ConsentDisclaimerProps> = ({
  className = '',
  variant = 'compact',
}) => {
  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200 ${className}`}>
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <p className="leading-tight">
          Bảo mật thông tin riêng tư theo chính sách{' '}
          <span className="font-mono text-slate-700">{CONTACT_POLICY_VERSION}</span>. Đối tác chỉ được cấp quyền xem liên lạc khi đơn hàng được chấp nhận chính thức.
        </p>
      </div>
    );
  }

  return (
    <div className={`p-4 rounded-xl border border-blue-100 bg-blue-50/60 text-slate-700 text-xs space-y-2 ${className}`}>
      <div className="flex items-center gap-2 font-semibold text-blue-950">
        <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
        <span>Chính sách bảo mật liên lạc giao dịch (Privacy-L2)</span>
      </div>
      <p className="leading-relaxed text-slate-600">
        Mamihub áp dụng tiêu chuẩn bảo mật dữ liệu cấp 2 (Privacy-L2). Toàn bộ thông tin nhạy cảm (tên, số điện thoại, địa chỉ nhà) được mã hóa riêng biệt và gắn với mã lựa chọn (selection).
      </p>
      <ul className="list-disc pl-4 space-y-1 text-slate-600">
        <li>
          Đối tác mua/bán <strong>không thể xem số điện thoại hoặc địa chỉ chi tiết</strong> trong quá trình thương lượng/báo giá.
        </li>
        <li>
          Chỉ sau khi cả hai bên đạt thỏa thuận và đơn hàng được chuyển sang trạng thái chấp nhận (Accepted Order), thông tin cần thiết mới được mở theo thời hạn quy định.
        </li>
        <li>
          Bạn có thể thay đổi địa chỉ nhận hàng hoặc rút lại sự đồng ý liên lạc bất kỳ lúc nào trước khi giao dịch được xác lập.
        </li>
      </ul>
      <div className="flex items-center gap-1.5 text-[11px] text-blue-800 pt-1">
        <Info className="w-3.5 h-3.5 shrink-0" />
        <span>Chính sách tham chiếu: {CONTACT_POLICY_VERSION} (Sandbox/Model B Preview)</span>
      </div>
    </div>
  );
};
