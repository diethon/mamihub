import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'motion/react';
import { 
  ArrowRight, 
  Heart, 
  Smartphone, 
  ShieldCheck, 
  Sparkles, 
  ChevronDown,
  ShoppingBag,
  Star
} from 'lucide-react';

interface InteractiveHeroProps {
  onOpenDownloadModal?: () => void;
}

export const InteractiveHero: React.FC<InteractiveHeroProps> = ({ onOpenDownloadModal }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Mouse Parallax Physics
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Smooth spring physics for organic motion
  const springConfig = { damping: 25, stiffness: 120, mass: 0.5 };
  const smoothMouseX = useSpring(mouseX, springConfig);
  const smoothMouseY = useSpring(mouseY, springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    // Normalized coordinates from -1 to 1
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative min-h-[94vh] lg:min-h-screen pt-28 pb-16 lg:pb-24 flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#FFF0F5]/40 via-[#FFF9F6] to-[#FFF9F6]"
    >
      {/* Ambient Lighting & Depth Glows */}
      <div 
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] lg:w-[900px] h-[450px] lg:h-[600px] rounded-full pointer-events-none -z-10"
        style={{
          background: 'radial-gradient(circle, rgba(233,84,131,0.13) 0%, rgba(255,240,245,0.4) 45%, rgba(255,249,246,0) 70%)',
          filter: 'blur(50px)',
        }}
      />
      
      <div 
        className="absolute top-16 right-[-5%] w-[380px] h-[380px] rounded-full pointer-events-none -z-10"
        style={{
          background: 'radial-gradient(circle, rgba(254,205,211,0.25) 0%, rgba(255,249,246,0) 70%)',
          filter: 'blur(40px)',
        }}
      />

      {/* Decorative Brand Curve Lines */}
      <div className="absolute inset-0 pointer-events-none opacity-20 -z-10 overflow-hidden">
        <img
          src="/assets/brand/banners/LINES.webp"
          alt=""
          className="w-full h-full object-cover object-center mix-blend-multiply scale-110"
        />
      </div>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex-1 flex items-center my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center w-full">
          
          {/* Left Column: Expressive Headline & Strategic Storytelling */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 xl:col-span-6 z-10 text-center lg:text-left pt-4 lg:pt-0"
          >
            {/* Pill Tag */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#E95483]/20 shadow-sm shadow-[#E95483]/10 text-xs sm:text-sm font-semibold text-[#E95483] mb-4 sm:mb-6 backdrop-blur-sm"
            >
              <span className="flex h-2 w-2 rounded-full bg-[#E95483] animate-pulse" />
              <span>Thương hiệu Mẹ & Bé Thông Thái Việt Nam</span>
              <Sparkles className="w-3.5 h-3.5 text-[#E95483]" />
            </motion.div>

            {/* Display Headline */}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight text-[#172238] leading-[1.08] mb-5">
              Trao gửi <span className="text-[#E95483] relative inline-block">
                yêu thương
                <svg className="absolute -bottom-2 left-0 w-full h-3 text-[#E95483]/30" viewBox="0 0 100 20" preserveAspectRatio="none">
                  <path d="M0,15 Q50,0 100,15" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>,
              <br />
              tiếp nối hành trình <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#172238] via-[#E95483] to-[#172238]">
                bé khôn lớn.
              </span>
            </h1>

            {/* Emotional Narrative Lead */}
            <p className="text-base sm:text-lg lg:text-xl text-[#172238]/75 font-ui max-w-xl mx-auto lg:mx-0 leading-relaxed mb-8">
              Nền tảng mua bán đồ mẹ & bé đã qua sử dụng và <strong>trao tặng 0đ cộng đồng</strong> hàng đầu Việt Nam. Mỗi món đồ đều được kiểm định kỹ lưỡng, giữ trọn an toàn để trao thêm một nụ cười mới.
            </p>

            {/* Strategic Call-to-Action Group */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 sm:gap-4 mb-8">
              <button
                onClick={() => scrollToSection('showroom')}
                className="w-full sm:w-auto px-7 py-4 rounded-full bg-[#E95483] hover:bg-[#D83B6C] text-white font-semibold text-base shadow-lg shadow-[#E95483]/30 transition-all transform hover:-translate-y-1 active:translate-y-0 flex items-center justify-center gap-2 group cursor-pointer"
              >
                <ShoppingBag className="w-5 h-5 transition-transform group-hover:scale-110" />
                <span>Khám phá Showroom</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                onClick={() => scrollToSection('story')}
                className="w-full sm:w-auto px-6 py-4 rounded-full bg-white hover:bg-[#FFF0F5] text-[#172238] hover:text-[#E95483] font-semibold text-base border-2 border-[#E95483]/20 hover:border-[#E95483] transition-all transform hover:-translate-y-1 active:translate-y-0 flex items-center justify-center gap-2 group shadow-sm cursor-pointer"
              >
                <Heart className="w-5 h-5 text-[#E95483] transition-transform group-hover:scale-125" />
                <span>Câu Chuyện & Tặng 0đ</span>
              </button>

              {onOpenDownloadModal && (
                <button
                  onClick={onOpenDownloadModal}
                  className="w-full sm:w-auto px-5 py-4 rounded-full bg-[#172238]/5 hover:bg-[#172238]/10 text-[#172238] font-medium text-sm transition-colors flex items-center justify-center gap-2 border border-gray-200/60 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-[#172238]" />
                  <span>Tải App APK</span>
                </button>
              )}
            </div>

            {/* Trust Indicators */}
            <div className="pt-2 border-t border-gray-200/60 flex flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-6 text-xs sm:text-sm text-[#172238]/70">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#E95483]" />
                <span className="font-semibold text-[#172238]">100% Tin đăng kiểm duyệt</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold text-[#172238]">Trao tặng 0đ nhân văn</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span className="font-semibold text-[#172238]">50,000+ Mẹ tin dùng</span>
              </div>
            </div>
          </motion.div>

          {/* Right Column: 3D Mascot Centerpiece & Orbiting Floating Objects */}
          <div className="lg:col-span-6 xl:col-span-6 relative flex items-center justify-center min-h-[420px] sm:min-h-[500px] lg:min-h-[580px]">
            
            {/* Center Mascot Anchor: Thỏ Mamihub */}
            <motion.div
              style={shouldReduceMotion ? {} : {
                x: smoothMouseX,
                y: smoothMouseY,
              }}
              className="relative z-20 flex flex-col items-center select-none"
            >
              {/* Soft Drop Shadow Ellipse */}
              <div 
                className="absolute -bottom-6 w-52 sm:w-64 h-12 bg-[#172238]/15 rounded-full blur-md"
                style={{
                  transform: 'scaleY(0.4)',
                }}
              />

              {/* Animated Thỏ Character */}
              <motion.div
                animate={shouldReduceMotion ? {} : {
                  y: [-8, 8, -8],
                  rotate: [-1.2, 1.2, -1.2],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 5.5,
                  ease: "easeInOut",
                }}
                className="relative"
              >
                <img
                  src="/assets/brand/3d/Tho.webp"
                  alt="Mascot Thỏ Mamihub"
                  className="w-[280px] sm:w-[350px] md:w-[410px] lg:w-[440px] xl:w-[480px] h-auto object-contain drop-shadow-[0_20px_35px_rgba(233,84,131,0.22)] filter"
                />

                {/* Playful Floating Speech Badge */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.5, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ delay: 0.6, type: "spring", stiffness: 200 }}
                  className="absolute -top-3 -right-2 sm:right-4 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-xl shadow-[#E95483]/15 border border-[#E95483]/20 flex items-center gap-2 cursor-default pointer-events-none"
                >
                  <span className="text-xl">🐰</span>
                  <div className="text-left">
                    <p className="text-[11px] font-bold text-[#E95483] leading-none">Xin chào mẹ!</p>
                    <p className="text-[10px] text-[#172238]/70 font-medium">Bé đã sẵn sàng khám phá</p>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Orbiting 3D Float Elements */}
            
            {/* 1. Xe Đẩy (Top Left) */}
            <motion.div
              style={shouldReduceMotion ? {} : {
                x: smoothMouseX.get() ? -smoothMouseX.get() * 25 : 0,
                y: smoothMouseY.get() ? -smoothMouseY.get() * 25 : 0,
              }}
              animate={shouldReduceMotion ? {} : {
                y: [-12, 12, -12],
                rotate: [-4, 3, -4],
              }}
              transition={{
                repeat: Infinity,
                duration: 6.2,
                ease: "easeInOut",
              }}
              className="absolute top-2 left-2 sm:top-4 sm:left-4 z-10 w-24 sm:w-32 lg:w-36 pointer-events-none select-none"
            >
              <img
                src="/assets/brand/3d/Xeday.webp"
                alt="Xe đẩy em bé 3D"
                className="w-full h-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.12)] filter"
              />
            </motion.div>

            {/* 2. Bình Sữa (Top Right) */}
            <motion.div
              style={shouldReduceMotion ? {} : {
                x: smoothMouseX.get() ? smoothMouseX.get() * 20 : 0,
                y: smoothMouseY.get() ? -smoothMouseY.get() * 20 : 0,
              }}
              animate={shouldReduceMotion ? {} : {
                y: [10, -10, 10],
                rotate: [3, -5, 3],
              }}
              transition={{
                repeat: Infinity,
                duration: 4.8,
                ease: "easeInOut",
                delay: 0.3,
              }}
              className="absolute top-4 right-2 sm:top-6 sm:right-6 z-30 w-20 sm:w-28 lg:w-32 pointer-events-none select-none"
            >
              <img
                src="/assets/brand/3d/Binhsua.webp"
                alt="Bình sữa em bé 3D"
                className="w-full h-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.12)] filter"
              />
            </motion.div>

            {/* 3. Ngựa Gỗ Bập Bênh (Middle Right) */}
            <motion.div
              style={shouldReduceMotion ? {} : {
                x: smoothMouseX.get() ? smoothMouseX.get() * 30 : 0,
                y: smoothMouseY.get() ? smoothMouseY.get() * 15 : 0,
              }}
              animate={shouldReduceMotion ? {} : {
                y: [-14, 14, -14],
                rotate: [5, -4, 5],
              }}
              transition={{
                repeat: Infinity,
                duration: 5.8,
                ease: "easeInOut",
                delay: 0.7,
              }}
              className="absolute top-1/2 -right-4 sm:-right-2 z-10 w-24 sm:w-32 lg:w-36 pointer-events-none select-none"
            >
              <img
                src="/assets/brand/3d/Ngua.webp"
                alt="Ngựa gỗ bập bênh 3D"
                className="w-full h-auto drop-shadow-[0_15px_25px_rgba(0,0,0,0.12)] filter"
              />
            </motion.div>

            {/* 4. Bộ Quần Áo Bé (Bottom Left) */}
            <motion.div
              style={shouldReduceMotion ? {} : {
                x: smoothMouseX.get() ? -smoothMouseX.get() * 20 : 0,
                y: smoothMouseY.get() ? -smoothMouseY.get() * 20 : 0,
              }}
              animate={shouldReduceMotion ? {} : {
                y: [12, -12, 12],
                rotate: [-3, 4, -3],
              }}
              transition={{
                repeat: Infinity,
                duration: 5.2,
                ease: "easeInOut",
                delay: 1.1,
              }}
              className="absolute bottom-4 left-4 sm:bottom-8 sm:left-6 z-30 w-22 sm:w-28 lg:w-32 pointer-events-none select-none"
            >
              <img
                src="/assets/brand/3d/Ao.webp"
                alt="Quần áo em bé 3D"
                className="w-full h-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.12)] filter"
              />
            </motion.div>

            {/* 5. Hoa Hồng 3D (Top Center Accent) */}
            <motion.div
              animate={shouldReduceMotion ? {} : {
                y: [-8, 8, -8],
                rotate: [0, 18, 0],
              }}
              transition={{
                repeat: Infinity,
                duration: 7,
                ease: "easeInOut",
                delay: 0.5,
              }}
              className="absolute top-0 sm:-top-4 left-1/3 z-10 w-16 sm:w-20 lg:w-24 pointer-events-none select-none opacity-90"
            >
              <img
                src="/assets/brand/3d/Hoa.webp"
                alt="Bông hoa 3D"
                className="w-full h-auto drop-shadow-md filter"
              />
            </motion.div>

            {/* 6. Giày Tập Đi (Bottom Right) */}
            <motion.div
              animate={shouldReduceMotion ? {} : {
                y: [-10, 10, -10],
                rotate: [-6, 6, -6],
              }}
              transition={{
                repeat: Infinity,
                duration: 4.5,
                ease: "easeInOut",
                delay: 1.4,
              }}
              className="absolute bottom-6 right-8 sm:bottom-10 sm:right-16 z-30 w-18 sm:w-24 lg:w-28 pointer-events-none select-none"
            >
              <img
                src="/assets/brand/3d/Giay.webp"
                alt="Giày tập đi 3D"
                className="w-full h-auto drop-shadow-lg filter"
              />
            </motion.div>

            {/* 7. Khối Cube (Background Accent) */}
            <motion.div
              animate={shouldReduceMotion ? {} : {
                rotate: [0, 360],
              }}
              transition={{
                repeat: Infinity,
                duration: 25,
                ease: "linear",
              }}
              className="absolute bottom-20 left-1/4 z-0 w-12 sm:w-16 pointer-events-none select-none opacity-60"
            >
              <img
                src="/assets/brand/3d/Cube.webp"
                alt="Khối đồ chơi Cube"
                className="w-full h-auto"
              />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Subtle Scroll Indicator */}
      <div className="w-full flex justify-center pt-6 pb-2">
        <button
          onClick={() => scrollToSection('story')}
          className="flex flex-col items-center gap-1.5 text-xs text-[#172238]/60 hover:text-[#E95483] transition-colors group cursor-pointer"
          aria-label="Cuộn xuống khám phá câu chuyện"
        >
          <span className="font-medium tracking-wide">Khám phá câu chuyện Mamihub</span>
          <motion.div
            animate={shouldReduceMotion ? {} : { y: [0, 5, 0] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
            className="w-7 h-7 rounded-full bg-white shadow-sm border border-gray-200/80 flex items-center justify-center group-hover:border-[#E95483]/40"
          >
            <ChevronDown className="w-4 h-4 text-[#E95483]" />
          </motion.div>
        </button>
      </div>
    </section>
  );
};
