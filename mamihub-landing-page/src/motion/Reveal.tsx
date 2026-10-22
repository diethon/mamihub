import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useMotionPreferences } from "./preferences";
import { revealViewport } from "./revealTiming";

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { enabled, rich } = useMotionPreferences();
  // Reading content stays opaque, including when a fast gesture skips the lead-in.
  return (
    <motion.div
      className={className}
      initial={enabled ? { y: rich ? 14 : 8 } : false}
      whileInView={{ y: 0 }}
      animate={!enabled ? { y: 0 } : undefined}
      viewport={revealViewport}
      transition={{
        duration: enabled ? 0.5 : 0,
        delay: enabled ? Math.min(delay, 0.12) : 0,
      }}
    >
      {children}
    </motion.div>
  );
}

export function RevealLine({
  children,
  delay = 0,
  hero = false,
}: {
  children: ReactNode;
  delay?: number;
  hero?: boolean;
}) {
  const { enabled } = useMotionPreferences();
  const visible = { opacity: 1, y: 0 };
  return (
    <motion.span
      className="reveal-line"
      initial={enabled ? { opacity: hero ? 0 : 1, y: hero ? 20 : 12 } : false}
      animate={hero || !enabled ? visible : undefined}
      whileInView={hero ? undefined : visible}
      viewport={revealViewport}
      transition={{
        duration: enabled ? (hero ? 0.65 : 0.5) : 0,
        delay: enabled ? Math.min(delay, 0.12) : 0,
      }}
    >
      {children}
    </motion.span>
  );
}

export function Divider({ className = "" }: { className?: string }) {
  const { enabled } = useMotionPreferences();
  return (
    <motion.span
      aria-hidden="true"
      className={`motion-divider ${className}`}
      initial={enabled ? { scaleX: 0 } : false}
      animate={!enabled ? { scaleX: 1 } : undefined}
      whileInView={{ scaleX: 1 }}
      viewport={revealViewport}
      transition={{ duration: enabled ? 0.55 : 0 }}
    />
  );
}
