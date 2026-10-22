import { useRef, type PointerEvent } from "react";
import { useSpring } from "motion/react";
import { useMotionPreferences } from "./preferences";

/** Read bounds once per gesture; pointer moves only update motion values. */
export function usePointerDepth(distance = 8) {
  const { rich } = useMotionPreferences();
  const bounds = useRef<DOMRect | null>(null);
  const x = useSpring(0, { stiffness: 110, damping: 24 });
  const y = useSpring(0, { stiffness: 110, damping: 24 });
  return {
    x,
    y,
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (rich && event.pointerType === "mouse")
        bounds.current = event.currentTarget.getBoundingClientRect();
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const rect = bounds.current;
      if (!rich || !rect || event.pointerType !== "mouse") return;
      x.set(
        Math.max(
          -1,
          Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1),
        ) * distance,
      );
      y.set(
        Math.max(
          -1,
          Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1),
        ) * distance,
      );
    },
    onPointerLeave: () => {
      bounds.current = null;
      x.set(0);
      y.set(0);
    },
  };
}
