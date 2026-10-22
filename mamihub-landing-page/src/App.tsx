import { useState } from "react";
import { LandingNav } from "./components/LandingNav";
import { InteractiveHero } from "./components/InteractiveHero";
import { BrandStory } from "./components/BrandStory";
import { ProductWorld } from "./components/ProductWorld";
import { HowItWorks } from "./components/HowItWorks";
import { WhyMamihub } from "./components/WhyMamihub";
import { AppDownloadSection } from "./components/AppDownloadSection";
import { CommunityFooter } from "./components/CommunityFooter";
import { ApkDownloadModal } from "./components/ApkDownloadModal";
import { FeedbackModal } from "./components/FeedbackModal";
import { MessageSquareHeart } from "lucide-react";
import { motion } from "motion/react";
import { MotionProvider } from "./motion/MotionProvider";
import { MotionControl } from "./motion/MotionControl";

export function App() {
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);

  const handleOpenDownloadModal = () => {
    setDownloadModalOpen(true);
  };

  const handleCloseDownloadModal = () => {
    setDownloadModalOpen(false);
  };

  const handleOpenFeedbackModal = () => {
    setFeedbackModalOpen(true);
  };

  const handleCloseFeedbackModal = () => {
    setFeedbackModalOpen(false);
  };

  return (
    <MotionProvider blocked={downloadModalOpen || feedbackModalOpen}>
      <div className="landing-page min-h-screen bg-[#FFF9F6] text-[#172238] font-ui antialiased selection:bg-[#E95483]/20 selection:text-[#E95483] relative">
        <a className="skip-link" href="#main-content">
          Đến nội dung chính
        </a>
        {/* Top Glassmorphic Navigation */}
        <LandingNav
          onOpenDownloadModal={handleOpenDownloadModal}
          onOpenFeedbackModal={handleOpenFeedbackModal}
        />

        <main id="main-content" tabIndex={-1}>
          {/* SECTION 1: Immersive Hero */}
          <InteractiveHero onOpenDownloadModal={handleOpenDownloadModal} />

          {/* SECTION 2: Brand Story */}
          <BrandStory />

          {/* SECTION 3: Interactive Product World */}
          <ProductWorld />

          {/* SECTION 4: How It Works */}
          <HowItWorks />

          {/* SECTION 5: Why Mamihub */}
          <WhyMamihub />

          {/* SECTION 6: Download The App */}
          <AppDownloadSection onOpenDownloadModal={handleOpenDownloadModal} />

          {/* SECTION 7: Community & Footer */}
          <CommunityFooter onOpenFeedbackModal={handleOpenFeedbackModal} />
        </main>

        <MotionControl />
        {/* Floating Feedback Trigger Pill */}
        <motion.button
          onClick={handleOpenFeedbackModal}
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.96 }}
          className="fixed bottom-6 right-6 z-40 px-4 py-3 rounded-full bg-white shadow-xl shadow-[#E95483]/20 border border-[#E95483]/30 text-[#E95483] hover:bg-[#FFF0F5] transition-all flex items-center gap-2 cursor-pointer group"
          aria-label="Mở hòm thư góp ý"
        >
          <div className="w-7 h-7 rounded-full bg-[#FFF0F5] group-hover:bg-[#E95483] group-hover:text-white transition-colors flex items-center justify-center">
            <MessageSquareHeart className="w-4 h-4 text-[#E95483] group-hover:text-white transition-colors" />
          </div>
          <span className="text-xs font-bold text-[#172238] group-hover:text-[#E95483] transition-colors pr-1 hidden sm:inline">
            Góp ý cho Mamihub
          </span>
        </motion.button>

        {/* Interactive APK Download Modal */}
        <ApkDownloadModal
          isOpen={downloadModalOpen}
          onClose={handleCloseDownloadModal}
        />

        {/* Interactive Feedback / Góp ý Modal */}
        <FeedbackModal
          isOpen={feedbackModalOpen}
          onClose={handleCloseFeedbackModal}
        />
      </div>
    </MotionProvider>
  );
}

export default App;
