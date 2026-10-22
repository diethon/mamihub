import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  ShoppingBag, 
  HelpCircle, 
  ChevronDown, 
  ArrowRight, 
  Smartphone, 
  ShieldCheck, 
  Sparkles,
  MapPin,
  Mail,
  Phone
} from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const faqs: FaqItem[] = [
  {
    question: 'Mamihub kiểm duyệt chất lượng sản phẩm như thế nào trước khi đăng?',
    answer: 'Đội ngũ chuyên viên Mamihub kiểm duyệt 100% hình ảnh thực tế từ các góc độ, xác minh tem mác và xuất xứ, đồng thời phân loại mức độ hao mòn (từ 85% đến 99%). Mọi sản phẩm hỏng hóc, rách, ố bẩn nặng hoặc thiếu linh kiện an toàn bắt buộc đều bị từ chối đăng tải.',
  },
  {
    question: 'Khu vực Trao Tặng 0đ có phát sinh bất kỳ khoản phí nào không?',
    answer: 'Mục Trao tặng 0đ tại Mamihub là sáng kiến phi lợi nhuận hoàn toàn miễn phí cho cả người tặng và người nhận. Nếu hai bên chọn tự gặp mặt nhận đồ, chi phí là 0 đồng. Nếu sử dụng dịch vụ giao vận hỏa tốc, người nhận chỉ cần thanh toán phí ship thực tế cho tài xế.',
  },
  {
    question: 'Tôi có thể vừa mua, vừa bán trên cùng một tài khoản không?',
    answer: 'Hoàn toàn được! Mamihub tích hợp trải nghiệm 2-trong-1 tiện lợi. Với một tài khoản duy nhất, bạn vừa có thể tìm kiếm đồ tốt giá rẻ cho con, vừa có thể đăng bán xe đẩy, đồ chơi con đã lớn để dọn dẹp không gian gia đình chỉ sau vài phút.',
  },
  {
    question: 'Nếu sản phẩm nhận được không đúng như ảnh kiểm định thì xử lý ra sao?',
    answer: 'Với chính sách Bảo vệ Mamihub Shield, số tiền thanh toán của bạn sẽ được giữ an toàn trong hệ thống. Bạn có quyền đồng kiểm khi nhận hàng. Nếu phát hiện sản phẩm khác mô tả hoặc có lỗi phát sinh chưa thông báo, bạn có thể bấm "Yêu cầu Trả hàng / Hoàn tiền" ngay trong ứng dụng.',
  },
];

interface CommunityFooterProps {
  onOpenDownloadModal?: () => void;
  onOpenFeedbackModal?: () => void;
}

export const CommunityFooter: React.FC<CommunityFooterProps> = ({ onOpenDownloadModal, onOpenFeedbackModal }) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <footer className="relative bg-gradient-to-b from-[#FFF9F6] via-white to-[#FFF0F5]/40 pt-20 pb-12 overflow-hidden border-t border-[#E95483]/10">
      
      {/* SECTION 7.1: Emotional Community Callout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-20 lg:mb-24">
        <div className="rounded-3xl bg-gradient-to-br from-[#172238] via-[#1E2C48] to-[#172238] text-white p-8 sm:p-12 lg:p-16 shadow-2xl relative overflow-hidden">
          
          {/* Subtle Ambient Glow */}
          <div 
            className="absolute -right-20 -bottom-20 w-[450px] h-[450px] rounded-full pointer-events-none -z-0"
            style={{
              background: 'radial-gradient(circle, rgba(233,84,131,0.25) 0%, rgba(23,34,56,0) 70%)',
              filter: 'blur(50px)',
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-8 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-xs sm:text-sm font-semibold text-pink-300 backdrop-blur-sm">
                <Sparkles className="w-3.5 h-3.5 text-pink-300" />
                <span>Cộng đồng nuôi con văn minh</span>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
                Cùng 50,000+ Mẹ Bỉm Sữa <br />
                <span className="text-[#E95483]">Tiếp Nối Vòng Tròn Yêu Thương</span>
              </h2>

              <p className="text-sm sm:text-base text-gray-300 font-ui leading-relaxed max-w-xl">
                Bắt đầu hành trình tiết kiệm chi phí thông minh và trao tặng nụ cười hạnh phúc đến những thiên thần nhỏ trên khắp đất nước.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-3.5 pt-2">
                <button
                  onClick={() => scrollToSection('showroom')}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#E95483] hover:bg-[#D83B6C] text-white font-semibold text-sm shadow-lg shadow-[#E95483]/30 transition-all flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Khám Phá Showroom</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>

                <button
                  onClick={() => scrollToSection('story')}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 border border-white/20 cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-pink-400" />
                  <span>Góc Trao Tặng 0đ</span>
                </button>
              </div>
            </div>

            {/* Mascot Visual on Dark Background */}
            <div className="lg:col-span-4 flex justify-center">
              <motion.div
                animate={{ y: [-8, 8, -8] }}
                transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
                className="w-48 sm:w-56 lg:w-64 select-none"
              >
                <img
                  src="/assets/brand/3d/Tho.webp"
                  alt="Thỏ Mamihub"
                  className="w-full h-auto object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.5)]"
                />
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 7.2: Interactive FAQ Accordion */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-20 lg:mb-24">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF0F5] border border-[#E95483]/20 text-xs sm:text-sm font-semibold text-[#E95483] mb-3">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Giải đáp thắc mắc</span>
          </div>

          <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#172238]">
            Những câu hỏi thường gặp
          </h3>
          <p className="mt-2 text-sm text-[#172238]/70 font-ui">
            Mọi điều ba mẹ cần biết để an tâm trải nghiệm Mamihub
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-gray-200/80 bg-white overflow-hidden shadow-sm transition-all"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-ui font-semibold text-sm sm:text-base text-[#172238] hover:text-[#E95483] transition-colors cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <div
                    className={`w-7 h-7 rounded-full bg-[#FFF9F6] flex items-center justify-center shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 bg-[#FFF0F5] text-[#E95483]' : 'text-gray-400'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="px-5 pb-5 text-sm text-[#172238]/75 leading-relaxed font-ui border-t border-gray-100 pt-3">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {onOpenFeedbackModal && (
          <div className="mt-8 text-center p-6 rounded-2xl bg-[#FFF9F6] border border-[#E95483]/15">
            <p className="text-sm text-[#172238]/80 font-ui mb-3">
              Chưa tìm thấy giải đáp bạn cần, hoặc muốn đóng góp ý kiến xây dựng cho Mamihub?
            </p>
            <button
              onClick={onOpenFeedbackModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E95483] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#E95483]/20 hover:bg-[#d63d6f] transition-all cursor-pointer"
            >
              <span>Gửi góp ý trực tiếp cho đội ngũ Mamihub</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* SECTION 7.3: Comprehensive Clean Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 border-t border-gray-200/60">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12 mb-12">
          
          {/* Brand Info Column */}
          <div className="lg:col-span-2 space-y-4">
            <a href="#" className="inline-block">
              <img
                src="/assets/brand/logos/LOGO MAMIHUB-01.webp"
                alt="Mamihub Logo"
                className="h-10 w-auto"
              />
            </a>

            <p className="text-sm text-[#172238]/75 font-ui leading-relaxed max-w-sm">
              Nền tảng mua bán đồ mẹ & bé đã qua sử dụng và trao tặng sản phẩm 0đ cho cộng đồng hàng đầu tại Việt Nam. Yêu thương trao gửi, tương lai đong đầy.
            </p>

            <div className="space-y-1.5 text-xs text-[#172238]/70 font-ui pt-1">
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#E95483]" />
                <span>Khu Công nghệ cao Hòa Lạc, Hà Nội, Việt Nam</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#E95483]" />
                <span>support@mamihub.vn</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#E95483]" />
                <span>1900 888 666 (Hỗ trợ 8h - 21h hàng ngày)</span>
              </p>
            </div>
          </div>

          {/* Navigation Links Column */}
          <div>
            <h4 className="font-ui text-sm font-bold text-[#172238] uppercase tracking-wider mb-4">
              Khám Phá Sàn
            </h4>
            <ul className="space-y-2.5 text-sm text-[#172238]/75 font-ui">
              <li>
                <a href="#showroom" onClick={() => scrollToSection('showroom')} className="hover:text-[#E95483] transition-colors cursor-pointer">
                  Tất cả dòng sản phẩm
                </a>
              </li>
              <li>
                <a href="#story" onClick={() => scrollToSection('story')} className="hover:text-[#E95483] transition-colors flex items-center gap-1.5 cursor-pointer">
                  <span className="w-2 h-2 rounded-full bg-[#E95483]" />
                  <span>Khu trao tặng 0đ</span>
                </a>
              </li>
              <li>
                <a href="#showroom" onClick={() => scrollToSection('showroom')} className="hover:text-[#E95483] transition-colors cursor-pointer">
                  Xe đẩy & Nôi nằm
                </a>
              </li>
              <li>
                <a href="#showroom" onClick={() => scrollToSection('showroom')} className="hover:text-[#E95483] transition-colors cursor-pointer">
                  Quần áo sợi organic
                </a>
              </li>
              <li>
                <a href="#showroom" onClick={() => scrollToSection('showroom')} className="hover:text-[#E95483] transition-colors cursor-pointer">
                  Bình sữa & Dụng cụ ăn dặm
                </a>
              </li>
              <li>
                <a href="#showroom" onClick={() => scrollToSection('showroom')} className="hover:text-[#E95483] transition-colors cursor-pointer">
                  Đồ chơi gỗ trí tuệ
                </a>
              </li>
            </ul>
          </div>

          {/* Information & Policies Column */}
          <div>
            <h4 className="font-ui text-sm font-bold text-[#172238] uppercase tracking-wider mb-4">
              Thông Tin & Hỗ Trợ
            </h4>
            <ul className="space-y-2.5 text-sm text-[#172238]/75 font-ui">
              <li>
                <a href="#story" onClick={() => scrollToSection('story')} className="hover:text-[#E95483] transition-colors cursor-pointer">
                  Về chúng tôi
                </a>
              </li>
              <li>
                <a href="#how-it-works" onClick={() => scrollToSection('how-it-works')} className="hover:text-[#E95483] transition-colors cursor-pointer">
                  Cẩm nang mua bán an toàn
                </a>
              </li>
              <li>
                <a href="#how-it-works" onClick={() => scrollToSection('how-it-works')} className="hover:text-[#E95483] transition-colors cursor-pointer">
                  Quy chuẩn kiểm định
                </a>
              </li>
              {onOpenFeedbackModal && (
                <li>
                  <button
                    onClick={onOpenFeedbackModal}
                    className="hover:text-[#E95483] text-[#E95483] font-medium transition-colors cursor-pointer text-left flex items-center gap-1.5"
                  >
                    <span>Hòm thư Góp ý & Phản hồi</span>
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* App & Community Column */}
          <div>
            <h4 className="font-ui text-sm font-bold text-[#172238] uppercase tracking-wider mb-4">
              Ứng Dụng Di Động
            </h4>
            <p className="text-xs text-[#172238]/70 font-ui leading-relaxed mb-3">
              Tải ứng dụng Android APK để nhận thông báo tức thì khi có đồ 0đ mới quanh bạn.
            </p>

            {onOpenDownloadModal && (
              <button
                onClick={onOpenDownloadModal}
                className="w-full py-2.5 px-3 rounded-xl bg-[#FFF0F5] hover:bg-[#FFE4EE] border border-[#E95483]/20 text-[#E95483] font-semibold text-xs transition-colors flex items-center justify-center gap-2 mb-3 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Tải Mamihub APK (v1.2)</span>
              </button>
            )}

            <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Bảo vệ quyền lợi cộng đồng</span>
            </div>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Rights */}
        <div className="pt-8 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500 font-ui">
          <p>© 2026 MamiHub Vietnam. Nền tảng mẹ & bé văn minh, tiếp nối yêu thương.</p>
          <div className="flex items-center gap-4">
            <a href="#story" onClick={() => scrollToSection('story')} className="hover:underline cursor-pointer">Điều khoản sử dụng</a>
            <span>•</span>
            <a href="#story" onClick={() => scrollToSection('story')} className="hover:underline cursor-pointer">Chính sách cộng đồng</a>
            <span>•</span>
            <a href="#how-it-works" onClick={() => scrollToSection('how-it-works')} className="hover:underline cursor-pointer">Hỏi đáp</a>
          </div>
        </div>

      </div>
    </footer>
  );
};
