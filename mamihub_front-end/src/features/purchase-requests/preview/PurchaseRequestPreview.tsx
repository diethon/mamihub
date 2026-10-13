import React, { useState } from 'react';
import { defaultMockAdapter, createInitialMockData } from '../mock/purchaseRequestMockAdapter';
import { ConsentDisclaimer } from '../components/ConsentDisclaimer';
import { BuyerRequestList, BuyerRequestDetail } from '../buyer';
import { SellerRequestList, SellerRequestDetail } from '../seller';
import { ShoppingBag, Store, Shield, RefreshCw, Sparkles, Layers } from 'lucide-react';
import { toast } from 'sonner';

interface PurchaseRequestPreviewProps {
  className?: string;
}

export const PurchaseRequestPreview: React.FC<PurchaseRequestPreviewProps> = ({ className = '' }) => {
  const [activeTab, setActiveTab] = useState<'buyer' | 'seller' | 'architecture'>('buyer');
  const [resetKey, setResetKey] = useState<number>(0);
  const [buyerSelectedId, setBuyerSelectedId] = useState<string | null>(null);
  const [sellerSelectedId, setSellerSelectedId] = useState<string | null>(null);

  const handleResetData = () => {
    defaultMockAdapter.reset(createInitialMockData());
    setBuyerSelectedId(null);
    setSellerSelectedId(null);
    setResetKey((k) => k + 1);
    toast.success('Đã khôi phục dữ liệu mock Model B về trạng thái ban đầu.');
  };

  return (
    <div className={`min-h-screen bg-[#fff7f9] text-[#0f172a] font-sans ${className}`}>
      {/* Top Banner */}
      <header className="bg-white border-b border-[#fbd8e0] sticky top-0 z-30 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#f17899] to-[#c7446b] flex items-center justify-center text-white shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-semibold text-xl text-[#0f172a]">
                  Mamihub Model B Sandbox
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#fbd8e0] text-[#c7446b]">
                  MOCK PREVIEW
                </span>
              </div>
              <p className="text-xs text-[#475569]">
                Giao thức thương lượng mua hàng & Báo giá vận chuyển (PR-2C.2 / PR-3A.1)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#fbd8e0] text-[#0f172a] hover:bg-[#fad7df] transition-colors cursor-pointer"
              title="Khôi phục dữ liệu ban đầu cho kịch bản demo"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#c7446b]" />
              Đặt lại dữ liệu mock
            </button>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="max-w-6xl mx-auto px-4 flex gap-2 border-t border-slate-100 pt-2">
          <button
            onClick={() => setActiveTab('buyer')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'buyer'
                ? 'border-[#c7446b] text-[#c7446b]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Giao diện Người mua (Buyer)
          </button>
          <button
            onClick={() => setActiveTab('seller')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'seller'
                ? 'border-[#c7446b] text-[#c7446b]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="w-4 h-4" />
            Giao diện Người bán (Seller)
          </button>
          <button
            onClick={() => setActiveTab('architecture')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'architecture'
                ? 'border-[#c7446b] text-[#c7446b]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-4 h-4" />
            Kiến trúc Model B & Privacy-L2
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {activeTab === 'buyer' && (
          <div className="space-y-4">
            <div className="bg-white p-3.5 rounded-xl border border-[#fbd8e0] flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Đang đóng vai: <strong className="text-slate-900">Người mua (Nguyễn Thị Hương - Synthetic)</strong>
              </span>
              <span className="text-[11px] text-slate-500">
                Mã định danh: <code className="bg-slate-100 px-1.5 py-0.5 rounded">buyer-synth-01</code>
              </span>
            </div>

            {buyerSelectedId ? (
              <BuyerRequestDetail
                key={`${buyerSelectedId}-${resetKey}`}
                requestId={buyerSelectedId}
                onBack={() => setBuyerSelectedId(null)}
                adapter={defaultMockAdapter}
                onUpdated={() => setResetKey((k) => k + 1)}
              />
            ) : (
              <BuyerRequestList
                key={resetKey}
                onSelectRequest={(id) => setBuyerSelectedId(id)}
                adapter={defaultMockAdapter}
              />
            )}
          </div>
        )}

        {activeTab === 'seller' && (
          <div className="space-y-4">
            <div className="bg-white p-3.5 rounded-xl border border-[#fbd8e0] flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Đang đóng vai: <strong className="text-slate-900">Người bán (Mẹ Bé Shop - Synthetic)</strong>
              </span>
              <span className="text-[11px] text-slate-500">
                Mã định danh: <code className="bg-slate-100 px-1.5 py-0.5 rounded">seller-synth-01</code>
              </span>
            </div>

            {sellerSelectedId ? (
              <SellerRequestDetail
                key={`${sellerSelectedId}-${resetKey}`}
                requestId={sellerSelectedId}
                onBack={() => setSellerSelectedId(null)}
                adapter={defaultMockAdapter}
                onStateChange={() => setResetKey((k) => k + 1)}
              />
            ) : (
              <SellerRequestList
                key={resetKey}
                onSelectRequest={(id) => setSellerSelectedId(id)}
                adapter={defaultMockAdapter}
                resetKey={resetKey}
              />
            )}
          </div>
        )}

        {activeTab === 'architecture' && (
          <div className="space-y-6">
            <ConsentDisclaimer variant="full" />

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#c7446b]" />
                <h3 className="font-display font-semibold text-lg text-slate-900">
                  Nguyên tắc kỹ thuật Model B (PR-2C.2 / PR-3A.1)
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                  <h4 className="font-semibold text-slate-900 text-sm">Giao thức Người mua (Buyer)</h4>
                  <ul className="list-disc pl-4 space-y-1 leading-relaxed">
                    <li>Khởi tạo ý định mua với số lượng (1–99), đơn giá và tên sản phẩm cố định từ Listing.</li>
                    <li>Thời hạn hiệu lực tối đa 48 giờ kể từ lúc tạo yêu cầu.</li>
                    <li>Có quyền đổi địa chỉ nhận hàng (làm vô hiệu hóa báo giá cũ và tăng revision).</li>
                    <li>Có quyền rút lại đồng ý xác nhận báo giá hoặc hủy yêu cầu khi còn PENDING.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                  <h4 className="font-semibold text-slate-900 text-sm">Giao thức Người bán (Seller)</h4>
                  <ul className="list-disc pl-4 space-y-1 leading-relaxed">
                    <li>Xem các yêu cầu mua và gửi báo giá cấu trúc chuẩn.</li>
                    <li>Hỗ trợ 2 hình thức: SELLER_DELIVERY (tự giao hoặc gặp mặt) và MANUAL_CARRIER (bưu điện).</li>
                    <li>Gặp mặt trực tiếp là SELLER_DELIVERY với requiresDeliveryAddress = false (không dùng enum PICKUP).</li>
                    <li>Phí vận chuyển nhập thực tế, không mặc định 30.000đ theo legacy.</li>
                    <li>Không hiển thị số điện thoại/địa chỉ chi tiết của người mua khi đơn chưa được chấp nhận chính thức.</li>
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                <p className="font-semibold">Trạng thái tích hợp hiện tại:</p>
                <p className="leading-relaxed">
                  Backend API PR-2C.2, PR-3A.1 và seller acceptance PR-3A.2 chỉ có trong sandbox module cô lập (`test/sandbox-purchase-requests.module.ts`).
                  Giao diện này sử dụng `PurchaseRequestMockAdapter` được gõ kiểu nghiêm ngặt (strict TypeScript) để mô phỏng chính xác hợp đồng DTO,
                  đáp ứng đầy đủ các kịch bản 409 conflict, hết hạn, và chuyển đổi trạng thái mà không ghi đè vào luồng Cart hay Checkout hiện có.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
