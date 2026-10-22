import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Smartphone, 
  ShoppingBag, 
  Menu, 
  X, 
  ChevronRight,
  ArrowUpRight,
  MessageSquareHeart
} from 'lucide-react';

interface LandingNavProps {
  onOpenDownloadModal?: () => void;
  onOpenFeedbackModal?: () => void;
}

export const LandingNav: React.FC<LandingNavProps> = ({ onOpenDownloadModal, onOpenFeedbackModal }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const top = element.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/90 backdrop-blur-md shadow-sm shadow-[#E95483]/5 py-3 border-b border-[#E95483]/10'
            : 'bg-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Brand Logo */}
          <a href="#" className="flex items-center gap-3 group">
            <motion.div 
              whileHover={{ rotate: [-2, 2, -2, 0], scale: 1.05 }}
              transition={{ duration: 0.4 }}
              className="relative"
            >
              <img
                src="/assets/brand/logos/LOGO MAMIHUB-01.webp"
                alt="Mamihub Logo"
                className="h-10 sm:h-12 w-auto object-contain drop-shadow-sm"
              />
            </motion.div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2 bg-white/70 backdrop-blur-md px-4 py-1.5 rounded-full border border-[#E95483]/15 shadow-sm shadow-[#E95483]/5">
            <a
              href="#showroom"
              onClick={(e) => scrollToSection(e, 'showroom')}
              className="px-3.5 py-1.5 text-sm font-medium text-[#172238] hover:text-[#E95483] rounded-full hover:bg-[#FFF0F5] transition-colors flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#E95483]" />
              <span>Chợ Mẹ & Bé</span>
            </a>

            <a
              href="#story"
              onClick={(e) => scrollToSection(e, 'story')}
              className="px-3.5 py-1.5 text-sm font-medium text-[#172238] hover:text-[#E95483] rounded-full hover:bg-[#FFF0F5] transition-colors flex items-center gap-1.5"
            >
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E95483] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E95483]"></span>
              </span>
              <span>Tặng 0đ</span>
            </a>

            <a
              href="#story"
              onClick={(e) => scrollToSection(e, 'story')}
              className="px-3.5 py-1.5 text-sm font-medium text-[#172238]/80 hover:text-[#E95483] rounded-full hover:bg-[#FFF0F5] transition-colors"
            >
              Câu chuyện
            </a>

            <a
              href="#showroom"
              onClick={(e) => scrollToSection(e, 'showroom')}
              className="px-3.5 py-1.5 text-sm font-medium text-[#172238]/80 hover:text-[#E95483] rounded-full hover:bg-[#FFF0F5] transition-colors"
            >
              Showroom
            </a>

            <a
              href="#how-it-works"
              onClick={(e) => scrollToSection(e, 'how-it-works')}
              className="px-3.5 py-1.5 text-sm font-medium text-[#172238]/80 hover:text-[#E95483] rounded-full hover:bg-[#FFF0F5] transition-colors"
            >
              Cách hoạt động
            </a>

            <a
              href="#download"
              onClick={(e) => scrollToSection(e, 'download')}
              className="px-3.5 py-1.5 text-sm font-medium text-[#172238]/80 hover:text-[#E95483] rounded-full hover:bg-[#FFF0F5] transition-colors flex items-center gap-1"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#E95483]" />
              <span>Tải App</span>
            </a>
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-3">
            {onOpenFeedbackModal && (
              <button
                onClick={onOpenFeedbackModal}
                className="px-3 py-2 text-xs font-semibold text-[#172238]/80 hover:text-[#E95483] hover:bg-[#FFF0F5] rounded-full transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Gửi góp ý cho ban quản trị"
              >
                <MessageSquareHeart className="w-3.5 h-3.5 text-[#E95483]" />
                <span>Góp ý</span>
              </button>
            )}

            {onOpenDownloadModal && (
              <button
                onClick={onOpenDownloadModal}
                className="px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#E95483] bg-[#FFF0F5] hover:bg-[#FFE4EE] rounded-full transition-colors flex items-center gap-1.5 border border-[#E95483]/20 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Cài App APK</span>
              </button>
            )}

            <a
              href="#showroom"
              onClick={(e) => scrollToSection(e, 'showroom')}
              className="relative group overflow-hidden px-5 py-2.5 rounded-full bg-[#E95483] hover:bg-[#D83B6C] text-white text-sm font-semibold shadow-md shadow-[#E95483]/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-1.5 cursor-pointer"
            >
              <span>Khám Phá Ngay</span>
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
            {onOpenFeedbackModal && (
              <button
                onClick={onOpenFeedbackModal}
                className="p-1.5 rounded-full bg-[#FFF0F5] text-[#E95483]"
                aria-label="Góp ý"
              >
                <MessageSquareHeart className="w-4 h-4" />
              </button>
            )}
            <a
              href="#showroom"
              onClick={(e) => scrollToSection(e, 'showroom')}
              className="px-3 py-1.5 rounded-full bg-[#E95483] text-white text-xs font-semibold shadow-sm"
            >
              Khám phá
            </a>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#172238] hover:bg-[#FFF0F5] transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 top-16 z-40 bg-white/95 backdrop-blur-lg border-b border-gray-100 shadow-xl p-6 md:hidden max-h-[85vh] overflow-y-auto"
          >
            <div className="flex flex-col gap-3">
              <a
                href="#showroom"
                onClick={(e) => scrollToSection(e, 'showroom')}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FFF0F5] text-[#E95483] font-semibold text-base"
              >
                <div className="flex items-center gap-3">
                  <ShoppingBag className="w-5 h-5 text-[#E95483]" />
                  <span>Khám phá Showroom Mẹ & Bé</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#E95483]" />
              </a>

              <a
                href="#story"
                onClick={(e) => scrollToSection(e, 'story')}
                className="p-3 text-base font-medium text-[#172238] border-b border-gray-100"
              >
                Câu chuyện thương hiệu
              </a>

              <a
                href="#showroom"
                onClick={(e) => scrollToSection(e, 'showroom')}
                className="p-3 text-base font-medium text-[#172238] border-b border-gray-100"
              >
                Showroom sản phẩm 3D
              </a>

              <a
                href="#how-it-works"
                onClick={(e) => scrollToSection(e, 'how-it-works')}
                className="p-3 text-base font-medium text-[#172238] border-b border-gray-100"
              >
                Quy trình mua & tặng an toàn
              </a>

              <a
                href="#download"
                onClick={(e) => scrollToSection(e, 'download')}
                className="p-3 text-base font-medium text-[#172238] border-b border-gray-100 flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#E95483]" />
                  <span>Tải ứng dụng Android</span>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#E95483]/10 text-[#E95483] font-bold">APK v1.2</span>
              </a>

              {onOpenFeedbackModal && (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenFeedbackModal();
                  }}
                  className="p-3 text-base font-medium text-[#172238] border-b border-gray-100 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-2">
                    <MessageSquareHeart className="w-4 h-4 text-[#E95483]" />
                    <span>Gửi góp ý & phản hồi</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
              )}

              {onOpenDownloadModal && (
                <div className="pt-2">
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenDownloadModal();
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-[#E95483] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-[#E95483]/20"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Tải tệp cài đặt APK Android</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
