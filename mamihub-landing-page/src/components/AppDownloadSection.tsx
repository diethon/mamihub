import React from 'react';
import { motion } from 'motion/react';
import { 
  Smartphone, 
  Download, 
  QrCode, 
  ShieldCheck, 
  CheckCircle, 
  Heart, 
  Bell, 
  Search, 
  ShoppingBag,
  Info
} from 'lucide-react';

interface AppDownloadSectionProps {
  onOpenDownloadModal?: () => void;
}

export const AppDownloadSection: React.FC<AppDownloadSectionProps> = ({ onOpenDownloadModal }) => {
  const downloadUrl = import.meta.env.VITE_APP_DOWNLOAD_URL || '';

  const handleDownloadClick = () => {
    if (downloadUrl) {
      window.location.href = downloadUrl;
    } else if (onOpenDownloadModal) {
      onOpenDownloadModal();
    }
  };

  return (
    <section id="download" className="py-24 lg:py-36 bg-gradient-to-b from-white via-[#FFF0F5]/30 to-[#FFF9F6] relative overflow-hidden">
      
      {/* Decorative Radial Background */}
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[650px] rounded-full pointer-events-none -z-10"
        style={{
          background: 'radial-gradient(circle, rgba(233,84,131,0.12) 0%, rgba(255,240,245,0.4) 50%, rgba(255,249,246,0) 75%)',
          filter: 'blur(60px)',
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Narrative, Download Actions & QR */}
          <div className="lg:col-span-6 space-y-8 text-center lg:text-left">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF0F5] border border-[#E95483]/20 text-xs sm:text-sm font-semibold text-[#E95483] mb-4">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Trải nghiệm di động tối ưu</span>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#172238] leading-[1.15]">
                Mamihub trên điện thoại — <br />
                <span className="text-[#E95483]">Mua bán & Trao tặng 0đ</span> <br className="hidden sm:inline" />
                mọi lúc, mọi nơi.
              </h2>

              <p className="mt-4 text-base sm:text-lg text-[#172238]/75 font-ui leading-relaxed max-w-xl mx-auto lg:mx-0">
                Nhận thông báo khi có đồ 0đ mới nhất quanh bạn, chat trao đổi an toàn và theo dõi tiến trình giao hàng theo thời gian thực trên ứng dụng Android dành riêng cho mẹ bỉm.
              </p>
            </div>

            {/* Version Badge & Status Indicator */}
            <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-2.5 p-2 rounded-2xl bg-white border border-gray-200/80 shadow-sm text-xs text-gray-600">
              <span className="px-2.5 py-1 rounded-xl bg-[#E95483]/10 text-[#E95483] font-bold">
                Bản phát hành v1.2.0 (Android APK)
              </span>
              <span>• Hỗ trợ Android 8.0+</span>
              <span>• Dung lượng ~24.8 MB</span>
              {downloadUrl ? (
                <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                  <CheckCircle className="w-3.5 h-3.5" /> Sẵn sàng tải
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-600 font-medium">
                  <Info className="w-3.5 h-3.5" /> Bản thử nghiệm nội bộ
                </span>
              )}
            </div>

            {/* Download Button & QR Section */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <button
                onClick={handleDownloadClick}
                className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#E95483] hover:bg-[#D83B6C] text-white font-semibold text-base shadow-xl shadow-[#E95483]/30 transition-all transform hover:-translate-y-1 active:translate-y-0 flex items-center justify-center gap-3 cursor-pointer group"
              >
                <Download className="w-5 h-5 transition-transform group-hover:scale-110" />
                <span>Tải tệp Mamihub .APK</span>
              </button>

              {onOpenDownloadModal && (
                <button
                  onClick={onOpenDownloadModal}
                  className="w-full sm:w-auto px-6 py-4 rounded-full bg-white hover:bg-[#FFF0F5] text-[#172238] hover:text-[#E95483] font-semibold text-sm border border-gray-200 hover:border-[#E95483]/40 transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-[#E95483]" />
                  <span>Quét mã QR quét tải</span>
                </button>
              )}
            </div>

            {/* 3-Step Simple Install Guide */}
            <div className="pt-4 border-t border-gray-200/60 text-left">
              <h3 className="font-ui text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
                Hướng dẫn cài đặt nhanh trong 3 bước:
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-white border border-gray-100 shadow-sm">
                  <span className="font-display text-sm font-bold text-[#E95483] block mb-1">01. Tải về</span>
                  <p className="text-xs text-gray-600 leading-tight">
                    Nhấn nút Tải APK để lưu tệp <code className="text-[#E95483] bg-[#FFF0F5] px-1 rounded">mamihub.apk</code> về máy.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-gray-100 shadow-sm">
                  <span className="font-display text-sm font-bold text-[#E95483] block mb-1">02. Cấp quyền</span>
                  <p className="text-xs text-gray-600 leading-tight">
                    Chọn "Cài đặt từ nguồn này" nếu trình duyệt Chrome/Android yêu cầu xác nhận.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-gray-100 shadow-sm">
                  <span className="font-display text-sm font-bold text-[#E95483] block mb-1">03. Trải nghiệm</span>
                  <p className="text-xs text-gray-600 leading-tight">
                    Mở ứng dụng Mamihub và bắt đầu mua sắm hoặc trao tặng 0đ ngay!
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Large Photorealistic Smartphone Mockup with Real Mobile UI */}
          <div className="lg:col-span-6 flex items-center justify-center relative">
            
            {/* Ambient Shadow under device */}
            <div className="absolute -bottom-8 w-72 h-16 bg-[#172238]/20 rounded-full blur-xl" />

            {/* Smartphone Outer Chassis */}
            <div className="relative z-10 w-[290px] sm:w-[320px] md:w-[340px] rounded-[48px] p-3.5 bg-gradient-to-b from-gray-800 via-gray-900 to-black shadow-2xl shadow-[#172238]/30 border-4 border-gray-700/50">
              
              {/* Phone Inner Screen Bezel */}
              <div className="relative rounded-[40px] overflow-hidden bg-white aspect-[9/19.5] border border-gray-200/50 flex flex-col justify-between select-none">
                
                {/* Status Bar */}
                <div className="pt-3 px-6 pb-2 flex items-center justify-between text-[11px] font-semibold text-[#172238] bg-[#FFF0F5]/50">
                  <span>9:41</span>
                  {/* Dynamic Island */}
                  <div className="w-20 h-4 bg-black rounded-full" />
                  <div className="flex items-center gap-1 text-[10px]">
                    <span>5G</span>
                    <div className="w-5 h-2.5 rounded-sm border border-[#172238] p-0.5 flex items-center">
                      <div className="w-full h-full bg-[#172238] rounded-2xs" />
                    </div>
                  </div>
                </div>

                {/* Simulated Mamihub Mobile App Header */}
                <div className="px-4 py-2.5 bg-[#FFF0F5]/50 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img
                      src="/assets/brand/logos/LOGO MAMIHUB-01.webp"
                      alt="Mamihub Mobile"
                      className="h-6 w-auto"
                    />
                  </div>
                  <div className="w-7 h-7 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-600">
                    <Bell className="w-3.5 h-3.5 text-[#E95483]" />
                  </div>
                </div>

                {/* Mobile Screen Body Content */}
                <div className="p-3.5 space-y-3 flex-1 overflow-hidden bg-gradient-to-b from-[#FFF9F6] to-white">
                  
                  {/* Search Bar */}
                  <div className="px-3 py-2 rounded-xl bg-white border border-gray-200/80 shadow-sm flex items-center gap-2 text-xs text-gray-400">
                    <Search className="w-3.5 h-3.5 text-[#E95483]" />
                    <span>Tìm xe đẩy, bình sữa, đồ 0đ...</span>
                  </div>

                  {/* Promo Banner Card inside Phone */}
                  <div className="p-3 rounded-2xl bg-gradient-to-r from-[#E95483] to-[#D83B6C] text-white shadow-md relative overflow-hidden">
                    <span className="text-[9px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full inline-block mb-1">
                      Khu Tặng 0đ
                    </span>
                    <p className="text-xs font-bold leading-tight">
                      Hôm nay có 42 món quà mới cho bé!
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold bg-white text-[#E95483] px-2.5 py-0.5 rounded-full">
                      <span>Nhận ngay</span>
                    </div>
                  </div>

                  {/* Simulated Product Feed Grid */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#172238]">
                      <span>Gợi ý cho bạn</span>
                      <span className="text-[#E95483] text-[10px]">Xem thêm</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {/* Product Card 1 */}
                      <div className="p-2 rounded-xl bg-white border border-gray-100 shadow-sm space-y-1">
                        <div className="aspect-square rounded-lg bg-[#FFF0F5] flex items-center justify-center p-1">
                          <img
                            src="/assets/brand/3d/Ao.webp"
                            alt="Quần áo bé"
                            className="w-12 h-12 object-contain"
                          />
                        </div>
                        <p className="text-[10px] font-bold text-[#172238] truncate">Set Body Organic</p>
                        <p className="text-[9px] font-bold text-[#E95483]">65.000đ</p>
                      </div>

                      {/* Product Card 2 (0đ item) */}
                      <div className="p-2 rounded-xl bg-white border border-emerald-100 shadow-sm space-y-1">
                        <div className="aspect-square rounded-lg bg-emerald-50 flex items-center justify-center p-1">
                          <img
                            src="/assets/brand/3d/Binhsua.webp"
                            alt="Bình sữa 0đ"
                            className="w-12 h-12 object-contain"
                          />
                        </div>
                        <p className="text-[10px] font-bold text-[#172238] truncate">Bình Pigeon 160ml</p>
                        <p className="text-[9px] font-bold text-emerald-600">Tặng 0đ</p>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Mobile Bottom Navigation Bar */}
                <div className="px-4 py-2.5 bg-white border-t border-gray-100 flex items-center justify-around text-gray-400">
                  <div className="flex flex-col items-center gap-0.5 text-[#E95483]">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span className="text-[8px] font-bold">Chợ</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <Heart className="w-3.5 h-3.5" />
                    <span className="text-[8px] font-medium">Tặng 0đ</span>
                  </div>
                  <div className="w-7 h-7 rounded-full bg-[#E95483] text-white flex items-center justify-center text-xs font-bold shadow-sm">
                    +
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <Search className="w-3.5 h-3.5" />
                    <span className="text-[8px] font-medium">Tìm kiếm</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <div className="w-3.5 h-3.5 rounded-full bg-gray-300" />
                    <span className="text-[8px] font-medium">Tôi</span>
                  </div>
                </div>

                {/* Home Indicator bar */}
                <div className="pb-1 pt-1 flex justify-center bg-white">
                  <div className="w-24 h-1 bg-gray-300 rounded-full" />
                </div>

              </div>
            </div>

            {/* Floating Live Interaction Chips Around the Phone */}
            
            {/* Chip 1: Giveaway success notification (Top Right) */}
            <motion.div
              animate={{ y: [-6, 6, -6] }}
              transition={{ repeat: Infinity, duration: 4.8, ease: "easeInOut" }}
              className="absolute -top-4 -right-2 sm:-right-8 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-xl border border-emerald-100 flex items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Heart className="w-4 h-4 fill-emerald-600" />
              </div>
              <div className="text-left">
                <p className="text-[11px] font-bold text-[#172238]">🎉 Đã tặng thành công!</p>
                <p className="text-[10px] text-gray-500">Xe đẩy Combi • Mẹ bé Bắp nhận</p>
              </div>
            </motion.div>

            {/* Chip 2: Verification Shield (Bottom Left) */}
            <motion.div
              animate={{ y: [6, -6, 6] }}
              transition={{ repeat: Infinity, duration: 5.2, ease: "easeInOut", delay: 0.5 }}
              className="absolute -bottom-2 -left-2 sm:-left-8 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-xl border border-[#E95483]/20 flex items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-xl bg-[#FFF0F5] text-[#E95483] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-[11px] font-bold text-[#E95483]">Đạt chuẩn thẩm định 98%</p>
                <p className="text-[10px] text-gray-500">100% Ảnh chụp thật đã duyệt</p>
              </div>
            </motion.div>

          </div>

        </div>
      </div>
    </section>
  );
};
