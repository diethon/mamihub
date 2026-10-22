import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, ArrowRight } from 'lucide-react';

interface Chapter {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  headline: string;
  storyText: string;
  quote: string;
  quoteAuthor: string;
  stats: { value: string; label: string };
  image3D: string;
  altText: string;
  themeColor: string;
  bgTone: string;
}

const chapters: Chapter[] = [
  {
    id: 'growth',
    number: '01',
    title: 'Bé Lớn Nhanh Như Một Chớp Mắt',
    subtitle: 'Kỷ niệm còn mới, hành trình chỉ vừa bắt đầu',
    headline: 'Một chiếc áo bé mặc ba tháng, một chiếc nôi ru em chỉ dùng đôi mùa.',
    storyText: 'Mỗi em bé lớn lên với tốc độ kỳ diệu. Rất nhiều món đồ cao cấp từ xe đẩy, nôi cũi, đến quần áo sợi organic chỉ vừa mới bóc tem vài lần đã chật. Thay vì để chúng nằm lặng lẽ trong góc tủ, tại sao không để chúng tiếp tục viết nên một câu chuyện mới?',
    quote: 'Mỗi món đồ mẹ nâng niu đều chứa đựng biết bao yêu thương ngày đầu đón con chào đời.',
    quoteAuthor: 'Hằng Nga — Mẹ bé Sóc (Hà Nội)',
    stats: { value: '92%', label: 'Đồ mẹ & bé vẫn còn độ mới trên 90% khi bé không còn dùng đến' },
    image3D: '/assets/brand/3d/Ao.webp',
    altText: 'Quần áo em bé cao cấp',
    themeColor: '#E95483',
    bgTone: 'from-[#FFF0F5] to-white',
  },
  {
    id: 'savings',
    number: '02',
    title: 'Tiêu Dùng Thông Thái, Nhẹ Gánh Chi Phí',
    subtitle: 'Nuôi con đủ đầy mà không lãng phí',
    headline: 'Tiết kiệm tới 70% chi phí nuôi con — Dành trọn vẹn tài chính cho dinh dưỡng và giáo dục.',
    storyText: 'Nuôi một em bé trong 3 năm đầu đời tiêu tốn hàng trăm triệu đồng cho các thiết bị chỉ dùng ngắn hạn. Mamihub trao cho các gia đình cơ hội mua lại đồ hiệu chuẩn xịn với giá chỉ bằng một phần ba, và sang nhượng lại dễ dàng khi con đã qua độ tuổi.',
    quote: 'Sắm xe đẩy Combi độ mới 95% chỉ với 1,8 triệu thay vì 7 triệu mua mới. Quá tuyệt vời!',
    quoteAuthor: 'Thu Thảo — Mẹ bé Bắp (TP.HCM)',
    stats: { value: '25 Triệu', label: 'Ngân sách trung bình một gia đình tiết kiệm được mỗi năm' },
    image3D: '/assets/brand/3d/Ngua.webp',
    altText: 'Ngựa gỗ và đồ chơi trí tuệ',
    themeColor: '#E95483',
    bgTone: 'from-[#FFF5F0] to-white',
  },
  {
    id: 'giving',
    number: '03',
    title: 'Góc Trao Tặng 0đ — Vòng Tròn Hạnh Phúc',
    subtitle: 'Nụ cười mới rạng rỡ cho những hoàn cảnh cần sẻ chia',
    headline: 'Cho đi là còn mãi. Món đồ 0đ sưởi ấm hàng ngàn mái ấm gia đình.',
    storyText: 'Mamihub không chỉ là một cái chợ mua bán. Chúng tôi tự hào xây dựng góc Tặng Đồ 0đ — nơi những người mẹ sẵn lòng trao tặng lại bình sữa, tã bỉm, xe nôi cho những bà mẹ đơn thân, những gia đình khó khăn để mọi em bé sinh ra đều được bảo bọc trọn vẹn.',
    quote: 'Nhận được chiếc nôi tặng 0đ còn rất mới lúc kinh tế khó khăn, mình đã rơi nước mắt vì cảm động.',
    quoteAuthor: 'Lan Anh — Mẹ bé Nhím (Đà Nẵng)',
    stats: { value: '18,500+', label: 'Món quà 0đ đã được trao tặng thành công qua cộng đồng' },
    image3D: '/assets/brand/3d/Hoa.webp',
    altText: 'Hoa hồng 3D biểu tượng yêu thương',
    themeColor: '#16A34A',
    bgTone: 'from-[#F0FDF4] to-white',
  },
];

export const BrandStory: React.FC = () => {
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const currentChapter = chapters[activeChapterIndex];

  return (
    <section id="story" className="relative py-20 lg:py-32 bg-[#FFF9F6] overflow-hidden">
      {/* Decorative Brand Lines Background */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1/2 h-full opacity-15 pointer-events-none -z-10">
        <img
          src="/assets/brand/banners/LINES 2.webp"
          alt=""
          className="w-full h-full object-cover object-right"
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Editorial Section Header */}
        <div className="mb-14 lg:mb-20 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF0F5] border border-[#E95483]/20 text-xs sm:text-sm font-semibold text-[#E95483] mb-4">
            <Heart className="w-3.5 h-3.5 fill-[#E95483]" />
            <span>Câu chuyện thương hiệu</span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold text-[#172238] leading-[1.12]">
            Vòng đời của món đồ nhỏ, <br />
            <span className="text-[#E95483]">tình yêu thương</span> không bao giờ cũ.
          </h2>

          <p className="mt-4 text-base sm:text-lg text-[#172238]/70 font-ui leading-relaxed">
            Mamihub ra đời từ sự thấu hiểu sâu sắc hành trình làm cha mẹ: đong đầy hạnh phúc nhưng cũng không ít trăn trở chi phí. Chúng tôi kết nối những món đồ còn tốt với những gia đình đang cần.
          </p>
        </div>

        {/* Chapter Navigation Tabs */}
        <div className="flex flex-col sm:flex-row gap-3 border-b border-gray-200/80 pb-4 mb-12">
          {chapters.map((ch, idx) => {
            const isActive = idx === activeChapterIndex;
            return (
              <button
                key={ch.id}
                onClick={() => setActiveChapterIndex(idx)}
                className={`group text-left px-5 py-3.5 rounded-2xl transition-all duration-300 flex-1 flex items-center justify-between border cursor-pointer ${
                  isActive
                    ? 'bg-white shadow-md shadow-[#E95483]/10 border-[#E95483]/30 scale-[1.01]'
                    : 'bg-white/50 hover:bg-white/80 border-transparent hover:border-gray-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`font-display text-lg font-bold transition-colors ${
                      isActive ? 'text-[#E95483]' : 'text-gray-400 group-hover:text-[#172238]'
                    }`}
                  >
                    {ch.number}
                  </span>
                  <div>
                    <h3 className={`font-ui text-sm font-semibold transition-colors ${
                      isActive ? 'text-[#172238]' : 'text-gray-500 group-hover:text-[#172238]'
                    }`}>
                      {ch.title}
                    </h3>
                    <p className="text-xs text-gray-400 hidden lg:block">
                      {ch.subtitle}
                    </p>
                  </div>
                </div>

                <div className={`w-2 h-2 rounded-full transition-all ${
                  isActive ? 'bg-[#E95483] scale-125' : 'bg-gray-300 opacity-40'
                }`} />
              </button>
            );
          })}
        </div>

        {/* Interactive Editorial Story Stage */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentChapter.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={`rounded-3xl p-6 sm:p-10 lg:p-14 bg-gradient-to-br ${currentChapter.bgTone} border border-gray-100 shadow-xl shadow-[#172238]/5 relative overflow-hidden`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              {/* Story Narrative & Typography */}
              <div className="lg:col-span-7 space-y-6">
                <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-widest text-[#E95483]">
                  CHƯƠNG {currentChapter.number} • {currentChapter.subtitle}
                </span>

                <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#172238] leading-snug">
                  {currentChapter.headline}
                </h3>

                <p className="text-base sm:text-lg text-[#172238]/80 leading-relaxed font-ui">
                  {currentChapter.storyText}
                </p>

                {/* Testimonial Quote Pill */}
                <div className="p-5 rounded-2xl bg-white/90 border border-gray-100 shadow-sm">
                  <p className="italic text-sm sm:text-base text-[#172238]/90 font-ui mb-2">
                    "{currentChapter.quote}"
                  </p>
                  <p className="text-xs font-semibold text-[#E95483]">
                    — {currentChapter.quoteAuthor}
                  </p>
                </div>

                {/* Key Metric Pill */}
                <div className="flex items-center gap-4 pt-2">
                  <div className="p-3 rounded-2xl bg-white shadow-sm border border-gray-100">
                    <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#E95483]">
                      {currentChapter.stats.value}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#172238]/70 font-medium max-w-xs">
                    {currentChapter.stats.label}
                  </p>
                </div>

                {/* Contextual Action Link */}
                <div className="pt-2">
                  <a
                    href="#showroom"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#E95483] hover:text-[#D83B6C] transition-colors cursor-pointer"
                  >
                    <span>Khám phá sản phẩm tuyển chọn trong Showroom</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* 3D Visual Artwork Display */}
              <div className="lg:col-span-5 flex items-center justify-center relative min-h-[300px] sm:min-h-[360px]">
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-64 h-64 rounded-full bg-white/80 blur-xl" />
                </div>

                <motion.div
                  animate={{
                    y: [-10, 10, -10],
                    rotate: [-2, 2, -2],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 6,
                    ease: 'easeInOut',
                  }}
                  className="relative z-10 w-64 sm:w-80 lg:w-96 select-none"
                >
                  <img
                    src={currentChapter.image3D}
                    alt={currentChapter.altText}
                    className="w-full h-auto object-contain drop-shadow-[0_20px_35px_rgba(233,84,131,0.25)]"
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
