import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useMotionPreferences } from "./preferences";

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
  return (
    <motion.div
      className={className}
      initial={enabled ? { opacity: 0, y: rich ? 22 : 12 } : false}
      whileInView={{ opacity: 1, y: 0 }}
      animate={!enabled ? { opacity: 1, y: 0 } : undefined}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: enabled ? 0.65 : 0, delay: enabled ? delay : 0 }}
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
      initial={enabled ? { opacity: 0, y: 20 } : false}
      animate={hero || !enabled ? visible : undefined}
      whileInView={hero ? undefined : visible}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: enabled ? 0.8 : 0, delay: enabled ? delay : 0 }}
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
      viewport={{ once: true }}
      transition={{ duration: enabled ? 0.9 : 0 }}
    />
  );
}
