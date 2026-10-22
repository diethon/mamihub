import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Send, 
  Truck, 
  ShieldCheck, 
  CheckCircle, 
  ArrowRight,
  Sparkles,
  MapPin
} from 'lucide-react';

interface Step {
  step: string;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  details: string[];
  mockUi: {
    tag: string;
    headline: string;
    meta: string;
    badge: string;
  };
  accentColor: string;
  image3D: string;
}

const steps: Step[] = [
  {
    step: '01',
    title: 'Khám Phá & Lựa Chọn Tin Cậy',
    subtitle: '100% hình thật, kiểm định rõ ràng độ mới',
    description: 'Tìm kiếm sản phẩm theo danh mục (xe đẩy, nôi, đồ chơi, thời trang) hoặc khám phá tủ đồ tặng 0đ gần nhà bạn. Mọi tin đăng đều hiển thị tình trạng thực tế và chứng chỉ thẩm định từ chuyên viên Mamihub.',
    icon: Search,
    details: [
      'Lọc theo khoảng cách địa lý (gần nhà lấy ngay)',
      'Phân loại độ mới minh bạch từ 85% đến 99%',
      'Tra cứu nguồn gốc xuất xứ & hoá đơn thương hiệu',
    ],
    mockUi: {
      tag: 'Kiểm định Mamihub Shield',
      headline: 'Xe đẩy Aprica Karoon Air (Độ mới 95%)',
      meta: 'Quận Cầu Giấy, Hà Nội • Cách bạn 1.8 km',
      badge: 'Đã xác thực ảnh thật',
    },
    accentColor: '#E95483',
    image3D: '/assets/brand/3d/Xeday.webp',
  },
  {
    step: '02',
    title: 'Gửi Yêu Cầu Mua Hoặc Nhận 0đ',
    subtitle: 'Bảo mật thông tin, kết nối an toàn',
    description: 'Nhấn "Đặt mua" với sự bảo vệ của chính sách Mamihub Shield (tiền chỉ chuyển cho người bán khi bạn xác nhận hài lòng), hoặc gửi một lời ngỏ ấm áp đến mẹ tặng đồ trong khu vực 0đ.',
    icon: Send,
    details: [
      'Giữ tiền an toàn trong ví đảm bảo Mamihub',
      'Chat trao đổi trực tiếp trên ứng dụng bảo mật',
      'Gửi thông điệp chân thành khi xin đồ tặng 0đ',
    ],
    mockUi: {
      tag: 'Lời ngỏ yêu thương',
      headline: '"Chào chị, em sắp sinh bé đầu lòng..."',
      meta: 'Đã gửi yêu cầu nhận Nôi rung tự động 0đ',
      badge: 'Bảo mật danh tính 100%',
    },
    accentColor: '#3B82F6',
    image3D: '/assets/brand/3d/Binhsua.webp',
  },
  {
    step: '03',
    title: 'Xác Nhận & Trao Gửi Yêu Thương',
    subtitle: 'Giao dịch viên mãn, trọn vẹn niềm tin',
    description: 'Người bán/người tặng kiểm tra thông tin và nhấn "Đồng ý". Hai bên chọn gặp mặt trực tiếp hoặc sử dụng dịch vụ giao vận hỏa tốc liên kết với Mamihub để trao nhận tận nhà.',
    icon: Truck,
    details: [
      'Kiểm tra hàng trước khi bấm hoàn tất giao dịch',
      'Đồng kiểm tra độ mới cùng tài xế nếu gọi ship',
      'Tích điểm uy tín cho cả người bán và người mua',
    ],
    mockUi: {
      tag: 'Giao dịch hoàn tất',
      headline: 'Đã trao món quà thành công đến Mẹ bé Cam!',
      meta: 'Tiết kiệm: 2.100.000đ • Đánh giá 5 sao ★★★★★',
      badge: 'Hoàn tất an toàn',
    },
    accentColor: '#16A34A',
    image3D: '/assets/brand/3d/Tho.webp',
  },
];

export const HowItWorks: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);
  const current = steps[activeStep];

  return (
    <section id="how-it-works" className="py-24 lg:py-32 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 lg:mb-20">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF0F5] border border-[#E95483]/20 text-xs sm:text-sm font-semibold text-[#E95483] mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Quy trình chuẩn mực</span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#172238] leading-tight">
            Cách Mamihub vận hành <br />
            <span className="text-[#E95483]">đơn giản & minh bạch</span>
          </h2>

          <p className="mt-4 text-base sm:text-lg text-[#172238]/70 font-ui leading-relaxed">
            Thiết kế chuyên biệt để ba mẹ bỉm sữa bận rộn có thể mua bán đồ cũ hoặc trao tặng đồ cho nhau nhanh gọn, an toàn và giàu tính nhân văn.
          </p>
        </div>

        {/* Visual Progress Journey Controller */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
          {steps.map((st, idx) => {
            const isActive = idx === activeStep;
            const Icon = st.icon;
            return (
              <button
                key={st.step}
                onClick={() => setActiveStep(idx)}
                className={`p-6 rounded-3xl text-left transition-all duration-300 relative border cursor-pointer ${
                  isActive
                    ? 'bg-[#FFF9F6] border-[#E95483]/40 shadow-lg shadow-[#E95483]/10 scale-[1.02]'
                    : 'bg-gray-50/60 hover:bg-gray-50 border-gray-100 hover:border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`font-display text-2xl font-bold transition-colors ${
                      isActive ? 'text-[#E95483]' : 'text-gray-400'
                    }`}
                  >
                    BƯỚC {st.step}
                  </span>

                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-colors ${
                      isActive ? 'bg-[#E95483] text-white' : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                <h3 className={`font-ui text-base font-bold mb-1 transition-colors ${
                  isActive ? 'text-[#172238]' : 'text-gray-600'
                }`}>
                  {st.title}
                </h3>
                <p className="text-xs text-gray-400 line-clamp-1">
                  {st.subtitle}
                </p>

                {/* Active Indicator Bar */}
                {isActive && (
                  <motion.div
                    layoutId="activeStepIndicator"
                    className="absolute -bottom-px left-8 right-8 h-1 bg-[#E95483] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Dynamic Journey Stage */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.step}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4 }}
            className="rounded-3xl bg-gradient-to-br from-[#FFF9F6] via-white to-[#FFF0F5]/50 border border-[#E95483]/15 shadow-xl p-6 sm:p-10 lg:p-14"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              {/* Left Column: Detailed Step Explanation */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-gray-200 text-xs font-semibold text-[#172238]">
                  <span>Hành trình Mamihub • Giai đoạn {current.step}/03</span>
                </div>

                <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#172238]">
                  {current.title}
                </h3>

                <p className="text-base sm:text-lg text-[#172238]/80 leading-relaxed font-ui">
                  {current.description}
                </p>

                {/* Value Checkpoints */}
                <div className="space-y-3 pt-2">
                  {current.details.map((detail, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                      </div>
                      <span className="text-sm sm:text-base text-[#172238] font-medium font-ui">
                        {detail}
                      </span>
                    </div>
                  ))}
                </div>

                {/* CTAs */}
                <div className="pt-4 flex flex-wrap items-center gap-4">
                  <a
                    href="#download"
                    className="px-6 py-3 rounded-full bg-[#E95483] hover:bg-[#D83B6C] text-white text-sm font-semibold shadow-md shadow-[#E95483]/20 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <span>Tải ứng dụng trải nghiệm</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Right Column: Interactive UI Simulation + 3D Render */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
                
                {/* Simulated Mamihub Verification Card */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1, duration: 0.4 }}
                  className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl border border-gray-100 relative z-10"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E95483] bg-[#FFF0F5] px-2.5 py-1 rounded-full">
                      {current.mockUi.tag}
                    </span>
                    <span className="text-[10px] text-gray-400 font-medium">Vừa cập nhật</span>
                  </div>

                  <h4 className="font-ui text-sm font-bold text-[#172238] mb-1">
                    {current.mockUi.headline}
                  </h4>

                  <p className="text-xs text-gray-500 mb-4 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-gray-400" />
                    <span>{current.mockUi.meta}</span>
                  </p>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-emerald-600">
                    <div className="flex items-center gap-1">
                      <ShieldCheck className="w-4 h-4" />
                      <span>{current.mockUi.badge}</span>
                    </div>
                    <span className="text-gray-400 font-normal">ID: #MMH-{current.step}89</span>
                  </div>
                </motion.div>

                {/* Floating 3D Artwork */}
                <motion.div
                  animate={{
                    y: [-8, 8, -8],
                    rotate: [-3, 3, -3],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 5,
                    ease: 'easeInOut',
                  }}
                  className="w-48 sm:w-56 mt-4 select-none"
                >
                  <img
                    src={current.image3D}
                    alt={current.title}
                    className="w-full h-auto object-contain drop-shadow-[0_15px_30px_rgba(233,84,131,0.2)]"
                  />
                </motion.div>
              </div>

            </div>
          </motion.div>
        </AnimatePresence>

      </div>
    </section>
  );
};
