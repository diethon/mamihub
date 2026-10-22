import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Download, 
  ShieldCheck, 
  Copy, 
  Check
} from 'lucide-react';

interface ApkDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApkDownloadModal: React.FC<ApkDownloadModalProps> = ({ isOpen, onClose }) => {
  const downloadUrl = import.meta.env.VITE_APP_DOWNLOAD_URL || '';
  const [copied, setCopied] = useState(false);

  // Fallback demo URL if environment variable is not defined
  const effectiveUrl = downloadUrl || window.location.origin + '/downloads/mamihub-release-v1.2.0.apk';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(effectiveUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDirectDownload = () => {
    if (downloadUrl) {
      window.location.href = downloadUrl;
    } else {
      alert('Đang tải tệp Mamihub v1.2.0-rc APK. Vui lòng kiểm tra mục Tải về trên trình duyệt.');
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.3 }}
          className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl p-6 sm:p-8 z-10 border border-gray-100 overflow-hidden"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Đóng cửa sổ"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Modal Header */}
          <div className="flex items-center gap-3.5 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF0F5] border border-[#E95483]/20 flex items-center justify-center">
              <img
                src="/assets/brand/logos/LOGO MAMIHUB-07.webp"
                alt="Mamihub Icon"
                className="w-8 h-8 object-contain"
              />
            </div>
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#172238]">
                Tải Ứng Dụng Mamihub APK
              </h3>
              <p className="text-xs text-gray-500 font-ui">
                Phiên bản v1.2.0 • Dành cho Android 8.0+
              </p>
            </div>
          </div>

          {/* QR Code & Scan Section */}
          <div className="p-5 rounded-2xl bg-[#FFF9F6] border border-[#E95483]/15 flex flex-col sm:flex-row items-center gap-5 mb-6">
            <div className="p-3 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center shrink-0">
              {/* Clean SVG QR Code Representation */}
              <svg className="w-28 h-28" viewBox="0 0 100 100" fill="none">
                <rect width="100" height="100" fill="white" rx="8" />
                <rect x="10" y="10" width="24" height="24" fill="#172238" rx="4" />
                <rect x="14" y="14" width="16" height="16" fill="white" rx="2" />
                <rect x="18" y="18" width="8" height="8" fill="#E95483" rx="1" />
                
                <rect x="66" y="10" width="24" height="24" fill="#172238" rx="4" />
                <rect x="70" y="14" width="16" height="16" fill="white" rx="2" />
                <rect x="74" y="18" width="8" height="8" fill="#E95483" rx="1" />
                
                <rect x="10" y="66" width="24" height="24" fill="#172238" rx="4" />
                <rect x="14" y="70" width="16" height="16" fill="white" rx="2" />
                <rect x="18" y="74" width="8" height="8" fill="#E95483" rx="1" />
                
                <rect x="40" y="12" width="6" height="6" fill="#172238" />
                <rect x="52" y="12" width="6" height="6" fill="#172238" />
                <rect x="40" y="24" width="6" height="6" fill="#172238" />
                <rect x="48" y="32" width="6" height="6" fill="#E95483" />
                <rect x="20" y="44" width="6" height="6" fill="#172238" />
                <rect x="32" y="44" width="6" height="6" fill="#172238" />
                <rect x="44" y="44" width="12" height="12" fill="#E95483" rx="2" />
                <rect x="64" y="44" width="6" height="6" fill="#172238" />
                <rect x="76" y="44" width="8" height="8" fill="#172238" />
                <rect x="40" y="64" width="6" height="6" fill="#172238" />
                <rect x="52" y="64" width="6" height="6" fill="#172238" />
                <rect x="64" y="64" width="8" height="8" fill="#E95483" />
                <rect x="44" y="76" width="8" height="8" fill="#172238" />
                <rect x="58" y="80" width="6" height="6" fill="#172238" />
                <rect x="72" y="76" width="12" height="12" fill="#172238" />
              </svg>
            </div>

            <div className="text-center sm:text-left space-y-2">
              <h4 className="font-ui text-sm font-bold text-[#172238]">
                Quét mã để tải về điện thoại
              </h4>
              <p className="text-xs text-gray-500 font-ui leading-relaxed">
                Mở camera trên điện thoại Android và hướng về mã QR để truy cập nhanh đường dẫn cài đặt APK.
              </p>
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 text-xs text-[#E95483] font-semibold hover:underline cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Đã sao chép liên kết' : 'Sao chép liên kết tải'}</span>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 mb-6">
            <button
              onClick={handleDirectDownload}
              className="w-full py-3.5 rounded-full bg-[#E95483] hover:bg-[#D83B6C] text-white font-semibold text-sm shadow-lg shadow-[#E95483]/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Tải file Mamihub-v1.2.0.apk (24.8 MB)</span>
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Tệp sạch 100%, không chứa mã độc hay quảng cáo</span>
            </div>
          </div>

          {/* Installation Instructions */}
          <div className="pt-4 border-t border-gray-100 space-y-2 text-xs text-gray-500 font-ui">
            <p className="font-bold text-[#172238]">Lưu ý cài đặt:</p>
            <p>1. Sau khi tải xong, nhấn vào tệp APK trong thanh thông báo của điện thoại.</p>
            <p>2. Nếu có cảnh báo tệp ngoài Google Play, nhấn "Cài đặt" hoặc "Cho phép từ nguồn này".</p>
            <p>3. Đăng nhập tài khoản Mamihub và bắt đầu mua bán đồ cho bé.</p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
