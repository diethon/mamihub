import React from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, 
  Coins, 
  Heart, 
  UserCheck, 
  ArrowRight,
  Award
} from 'lucide-react';

export const WhyMamihub: React.FC = () => {
  return (
    <section className="py-24 lg:py-36 bg-[#FFF9F6] relative overflow-hidden">
      
      {/* Background Soft Glow */}
      <div 
        className="absolute top-1/3 right-0 w-[600px] h-[600px] rounded-full pointer-events-none -z-10"
        style={{
          background: 'radial-gradient(circle, rgba(233,84,131,0.06) 0%, rgba(255,249,246,0) 70%)',
          filter: 'blur(60px)',
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-16 lg:mb-24">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF0F5] border border-[#E95483]/20 text-xs sm:text-sm font-semibold text-[#E95483] mb-4">
            <Award className="w-3.5 h-3.5" />
            <span>Giá trị cốt lõi</span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold text-[#172238] leading-[1.12]">
            Vì sao hàng chục ngàn mẹ bỉm <br />
            <span className="text-[#E95483]">trao gửi trọn niềm tin</span> cho Mamihub?
          </h2>

          <p className="mt-4 text-base sm:text-lg text-[#172238]/70 font-ui leading-relaxed">
            Chúng tôi xây dựng một chuẩn mực mới cho thị trường đồ mẹ & bé thứ cấp: an toàn tối đa cho trẻ nhỏ, minh bạch tuyệt đối cho người mua và thảnh thơi cho người bán.
          </p>
        </div>

        {/* 4 Pillars in a Dynamic Creative Asymmetric Layout */}
        <div className="space-y-12 lg:space-y-16">
          
          {/* Pillar 1: 100% Tin Đăng Kiểm Duyệt (Full-width Feature) */}
          <div className="rounded-3xl bg-white border border-gray-100 p-8 sm:p-12 lg:p-16 shadow-lg shadow-[#172238]/5 relative overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              <div className="lg:col-span-7 space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-[#FFF0F5] text-[#E95483] flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>

                <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#172238]">
                  Tin đăng được kiểm duyệt 100% trước khi công khai
                </h3>

                <p className="text-base sm:text-lg text-[#172238]/80 leading-relaxed font-ui">
                  Không để ba mẹ phải hoang mang trước những bức ảnh chụp mờ ảo hay thông tin sai lệch. Mọi bài đăng trên Mamihub đều trải qua quy trình xác thực đa tầng: kiểm tra ảnh thật từ nhiều góc độ, tình trạng hao mòn và nguồn gốc sản phẩm.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-2xl bg-[#FFF9F6] border border-gray-100">
                    <h4 className="font-ui text-sm font-bold text-[#172238] mb-1">
                      Từ chối hàng lỗi & kém chất lượng
                    </h4>
                    <p className="text-xs text-gray-500 font-ui leading-relaxed">
                      Loại bỏ các sản phẩm rách, nứt, hỏng hóc hoặc thiếu phụ kiện an toàn bảo vệ bé.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#FFF9F6] border border-gray-100">
                    <h4 className="font-ui text-sm font-bold text-[#172238] mb-1">
                      Đánh giá độ mới trung thực
                    </h4>
                    <p className="text-xs text-gray-500 font-ui leading-relaxed">
                      Phân hạng rõ ràng: 99% (như mới), 95% (ít dùng), 90% (tốt), không giấu giếm vết trầy xước.
                    </p>
                  </div>
                </div>
              </div>

              {/* Illustration Art */}
              <div className="lg:col-span-5 flex items-center justify-center relative">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  transition={{ duration: 0.4 }}
                  className="relative z-10 w-64 sm:w-80 select-none"
                >
                  <img
                    src="/assets/brand/3d/Tho.webp"
                    alt="Mamihub Kiểm duyệt an toàn"
                    className="w-full h-auto object-contain drop-shadow-[0_20px_35px_rgba(233,84,131,0.22)]"
                  />
                </motion.div>
              </div>

            </div>
          </div>

          {/* Pillars 2 & 3: Asymmetric Split Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            
            {/* Pillar 2: Mua bán đồ đã qua sử dụng */}
            <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#FFF5F0] via-white to-[#FFF9F6] border border-orange-100/80 p-8 sm:p-12 shadow-md relative overflow-hidden flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Coins className="w-6 h-6" />
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#172238]">
                  Mua bán đồ đã qua sử dụng — Tiết kiệm và văn minh
                </h3>

                <p className="text-sm sm:text-base text-[#172238]/75 leading-relaxed font-ui">
                  Giải bài toán kinh tế nuôi con bằng phương thức thông thái: sắm đồ hiệu từ Aprica, Chicco, Combi với chi phí tiết kiệm đáng kể, đồng thời thanh lý nhanh những món bé đã lớn để dọn gọn không gian sống.
                </p>
              </div>

              <div className="pt-8 flex items-center justify-center">
                <motion.div
                  whileHover={{ rotate: [-2, 2, -2] }}
                  transition={{ duration: 0.5 }}
                  className="w-48 sm:w-56"
                >
                  <img
                    src="/assets/brand/3d/Ngua.webp"
                    alt="Tiết kiệm chi phí"
                    className="w-full h-auto drop-shadow-md"
                  />
                </motion.div>
              </div>
            </div>

            {/* Pillar 3: Trao tặng 0đ cộng đồng */}
            <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#F0FDF4] via-white to-emerald-50/30 border border-emerald-100 p-8 sm:p-12 shadow-md relative overflow-hidden flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <Heart className="w-6 h-6" />
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#172238]">
                  Góc trao tặng 0đ — Tiếp nối tình yêu thương
                </h3>

                <p className="text-sm sm:text-base text-[#172238]/75 leading-relaxed font-ui">
                  Nơi những món đồ nhỏ bé trở thành món quà vô giá với những gia đình cần san sẻ. Quần áo sơ sinh, bình sữa, tã bỉm hay xe nôi được trao đi hoàn toàn miễn phí với tất cả sự trân trọng.
                </p>
              </div>

              <div className="pt-8 flex items-center justify-center">
                <motion.div
                  whileHover={{ scale: 1.08 }}
                  transition={{ duration: 0.5 }}
                  className="w-48 sm:w-56"
                >
                  <img
                    src="/assets/brand/3d/Hoa.webp"
                    alt="Trao tặng 0đ"
                    className="w-full h-auto drop-shadow-md"
                  />
                </motion.div>
              </div>
            </div>

          </div>

          {/* Pillar 4: Một tài khoản - Hai vị thế (Horizontal Banner) */}
          <div className="rounded-3xl bg-gradient-to-r from-[#172238] to-[#253350] text-white p-8 sm:p-12 lg:p-14 shadow-xl relative overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-pink-300">
                  <UserCheck className="w-4 h-4" />
                  <span>Trải nghiệm tích hợp liền mạch</span>
                </div>

                <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight">
                  Một tài khoản duy nhất — Vừa mua, vừa bán, vừa trao tặng
                </h3>

                <p className="text-sm sm:text-base text-gray-300 font-ui leading-relaxed max-w-2xl">
                  Không cần chuyển đổi phức tạp giữa các vai trò. Sáng bạn là người mua thông thái săn đồ tốt cho con, chiều bạn đăng bán chiếc xe đẩy con vừa qua tuổi, và tối bạn có thể gửi tặng đồ chơi cho một mẹ bỉm gần nhà.
                </p>

                <div className="pt-2 flex flex-wrap gap-4">
                  <a
                    href="#download"
                    className="px-6 py-3 rounded-full bg-[#E95483] hover:bg-[#D83B6C] text-white text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <span>Tải App ngay</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-4 flex justify-center">
                <div className="w-44 sm:w-52 lg:w-60">
                  <img
                    src="/assets/brand/3d/Cube.webp"
                    alt="Tài khoản linh hoạt"
                    className="w-full h-auto drop-shadow-[0_15px_30px_rgba(0,0,0,0.4)]"
                  />
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
