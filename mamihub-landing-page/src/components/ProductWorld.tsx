import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, ArrowUpRight } from 'lucide-react';

interface ShowroomCategory {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  priceNote: string;
  image3D: string;
  colSpan: string;
  bgClass: string;
  accentColor: string;
  features: string[];
}

const showroomCategories: ShowroomCategory[] = [
  {
    id: 'stroller',
    name: 'Xe Đẩy & Ghế Ngồi Ô Tô',
    badge: 'Kiểm định 5 sao',
    tagline: 'Combi, Aprica, Chicco — Giữ nguyên hệ thống giảm xóc và khung sườn vững chãi.',
    priceNote: 'Tiết kiệm từ 2.500.000đ',
    image3D: '/assets/brand/3d/Xeday.webp',
    colSpan: 'md:col-span-8 lg:col-span-7',
    bgClass: 'bg-gradient-to-br from-[#FFF0F5] via-[#FFF9F6] to-white',
    accentColor: '#E95483',
    features: ['Khung nhôm siêu nhẹ', 'Đệm thoáng khí 3D', 'Bảo hành kiểm định'],
  },
  {
    id: 'clothes',
    name: 'Thời Trang & Quần Áo Bé',
    badge: '100% Cotton Organic',
    tagline: 'Bộ liền thân, áo khoác len, body suit mềm mại nâng niu làn da non nớt của bé.',
    priceNote: 'Chỉ từ 45.000đ/bộ',
    image3D: '/assets/brand/3d/Ao.webp',
    colSpan: 'md:col-span-4 lg:col-span-5',
    bgClass: 'bg-gradient-to-br from-[#FFF5F0] via-white to-[#FFF9F6]',
    accentColor: '#F97316',
    features: ['Khử khuẩn trước giao', 'Không xù lông', 'Độ mới 90-99%'],
  },
  {
    id: 'baby-device',
    name: 'Bình Sữa & Dụng Cụ Ăn Dặm',
    badge: 'Chuẩn tiệt trùng',
    tagline: 'Bình Hegen, Pigeon, máy hút sữa Medela, máy hâm sữa đa năng chính hãng.',
    priceNote: 'Giảm 50% so với mua mới',
    image3D: '/assets/brand/3d/Binhsua.webp',
    colSpan: 'md:col-span-4 lg:col-span-4',
    bgClass: 'bg-gradient-to-br from-[#EFF6FF] via-white to-[#F8FAFC]',
    accentColor: '#3B82F6',
    features: ['Chất liệu PPSU an toàn', 'Núm ti thay mới 100%', 'Được kiểm tra máy móc'],
  },
  {
    id: 'toys',
    name: 'Đồ Chơi Gỗ & Trí Tuệ',
    badge: 'Montessori',
    tagline: 'Ngựa bập bênh, khối xếp hình, đồ chơi phát triển tư duy vận động sớm.',
    priceNote: 'Bền đẹp theo năm tháng',
    image3D: '/assets/brand/3d/Ngua.webp',
    colSpan: 'md:col-span-4 lg:col-span-4',
    bgClass: 'bg-gradient-to-br from-[#FEFCE8] via-white to-[#FFF9F6]',
    accentColor: '#CA8A04',
    features: ['Sơn an toàn cho bé', 'Gỗ tự nhiên bo tròn', 'Kích thích sáng tạo'],
  },
  {
    id: 'giveaway',
    name: 'Trạm Trao Tặng 0đ Cộng Đồng',
    badge: 'Lan tỏa yêu thương',
    tagline: 'Hàng trăm món đồ mẹ tặng hoàn toàn miễn phí. Dành cho mẹ và bé cần sẻ chia.',
    priceNote: 'Giá: 0 VNĐ',
    image3D: '/assets/brand/3d/Hoa.webp',
    colSpan: 'md:col-span-4 lg:col-span-4',
    bgClass: 'bg-gradient-to-br from-[#F0FDF4] via-emerald-50/40 to-white',
    accentColor: '#16A34A',
    features: ['100% Miễn phí', 'Kiểm duyệt tử tế', 'Giao tận tay mẹ'],
  },
];

export const ProductWorld: React.FC = () => {
  return (
    <section id="showroom" className="py-24 lg:py-32 bg-[#FFF9F6] relative overflow-hidden">
      {/* Background Glow */}
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[700px] rounded-full pointer-events-none -z-10"
        style={{
          background: 'radial-gradient(circle, rgba(233,84,131,0.08) 0%, rgba(255,249,246,0) 70%)',
          filter: 'blur(70px)',
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF0F5] border border-[#E95483]/20 text-xs sm:text-sm font-semibold text-[#E95483] mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Mini Showroom 3D</span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#172238] leading-tight">
              Khám phá thế giới đồ mẹ & bé <br />
              <span className="text-[#E95483]">chất lượng tuyển chọn</span>
            </h2>

            <p className="mt-3 text-base text-[#172238]/70 font-ui">
              Mỗi danh mục sản phẩm đều được các chuyên viên Mamihub xác thực hình ảnh, phụ kiện và tình trạng thực tế trước khi lên sàn.
            </p>
          </div>

          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#172238] hover:bg-[#E95483] text-white text-sm font-semibold transition-all transform hover:-translate-y-0.5 shadow-md shadow-[#172238]/10 cursor-pointer"
          >
            <span>Tìm hiểu quy trình mua</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>

        {/* Asymmetric Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8">
          {showroomCategories.map((cat) => (
            <div
              key={cat.id}
              className={`${cat.colSpan} group relative rounded-3xl p-6 sm:p-8 lg:p-10 border border-gray-100 shadow-sm hover:shadow-2xl transition-all duration-500 overflow-hidden ${cat.bgClass} flex flex-col justify-between cursor-pointer`}
            >
              {/* Top Meta Details */}
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <span 
                    className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm"
                    style={{ 
                      backgroundColor: `${cat.accentColor}15`, 
                      color: cat.accentColor 
                    }}
                  >
                    {cat.badge}
                  </span>

                  <span className="text-xs font-semibold text-[#172238]/60 bg-white/80 px-2.5 py-1 rounded-full border border-gray-100">
                    {cat.priceNote}
                  </span>
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#172238] group-hover:text-[#E95483] transition-colors mb-2">
                  {cat.name}
                </h3>

                <p className="text-sm text-[#172238]/75 font-ui max-w-sm leading-relaxed mb-4">
                  {cat.tagline}
                </p>

                {/* Feature Chips */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {cat.features.map((feat, fidx) => (
                    <span
                      key={fidx}
                      className="text-[11px] font-medium text-[#172238]/70 bg-white/70 px-2.5 py-1 rounded-lg border border-gray-100/80"
                    >
                      ✓ {feat}
                    </span>
                  ))}
                </div>
              </div>

              {/* 3D Visual Centerpiece inside Tile */}
              <div className="relative flex items-center justify-center min-h-[220px] sm:min-h-[260px] my-2">
                {/* Dynamic Shadow */}
                <div className="absolute bottom-2 w-36 h-6 bg-black/10 rounded-full blur-md group-hover:scale-110 transition-transform duration-500" />

                <motion.div
                  whileHover={{ scale: 1.08, rotate: [0, -3, 3, 0] }}
                  transition={{ duration: 0.5 }}
                  className="relative z-10 w-44 sm:w-52 lg:w-60 select-none"
                >
                  <img
                    src={cat.image3D}
                    alt={cat.name}
                    className="w-full h-auto object-contain drop-shadow-[0_15px_25px_rgba(0,0,0,0.12)] group-hover:drop-shadow-[0_20px_35px_rgba(233,84,131,0.25)] transition-all duration-500"
                  />
                </motion.div>
              </div>

              {/* Bottom Card Footer Action */}
              <div className="relative z-10 pt-4 border-t border-gray-100/80 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#172238] group-hover:text-[#E95483] transition-colors flex items-center gap-1">
                  Xem chi tiết dòng sản phẩm
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>

                <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-[#172238] group-hover:bg-[#E95483] group-hover:text-white transition-all">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
