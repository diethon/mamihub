import { m } from "motion/react";
import { Children, cloneElement, isValidElement, type ReactNode } from "react";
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
    <m.div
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
    </m.div>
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
  const { enabled, rich } = useMotionPreferences();
  // Animate whole Vietnamese words, preserving emphasis, spaces and line breaks.
  // Text stays opaque: quick scrolling must never leave a heading unreadable.
  const words = (nodes: ReactNode, prefix = "word"): ReactNode =>
    Children.map(nodes, (child, index) => {
      const key = `${prefix}-${index}`;
      if (typeof child === "string") {
        return child.split(/(\s+)/).map((part, wordIndex) =>
          !part || /^\s+$/.test(part) ? part : (
            <m.span
              key={`${key}-${wordIndex}`}
              className="motion-word"
              variants={{
                enter: { y: rich ? 38 : 20, rotate: rich ? -6 : -2, scale: 0.9 },
                settled: {
                  y: 0,
                  rotate: 0,
                  scale: 1,
                  transition: enabled
                    ? { type: "spring", stiffness: 380, damping: 18, mass: 0.65 }
                    : { duration: 0 },
                },
              }}
            >
              {part}
            </m.span>
          ),
        );
      }
      if (isValidElement<{ children?: ReactNode }>(child) && child.props.children) {
        return cloneElement(child, { key }, words(child.props.children, key));
      }
      return child;
    });
  return (
    <m.span
      className="reveal-line"
      initial={enabled ? "enter" : false}
      animate={hero || !enabled ? "settled" : undefined}
      whileInView={hero ? undefined : "settled"}
      viewport={{ once: true, amount: 0.1, margin: "0px 0px -16px 0px" }}
      variants={{
        enter: {},
        settled: {
          transition: {
            staggerChildren: enabled ? (rich ? 0.045 : 0.025) : 0,
            delayChildren: enabled ? Math.min(delay, 0.1) : 0,
          },
        },
      }}
    >
      {words(children)}
    </m.span>
  );
}

export function Divider({ className = "" }: { className?: string }) {
  const { enabled } = useMotionPreferences();
  return (
    <m.span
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
