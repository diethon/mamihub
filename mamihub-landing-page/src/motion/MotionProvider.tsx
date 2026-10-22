import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  LazyMotion,
  domAnimation,
  MotionConfig,
  useAnimationFrame,
} from "motion/react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

import { MotionContext } from "./preferences";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const getReducedMotion = () => window.matchMedia(reducedMotionQuery).matches;
function subscribeReducedMotion(update: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

function useDesktopMotion() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 1080px) and (hover: hover) and (pointer: fine)",
    );
    const memory =
      "deviceMemory" in navigator && typeof navigator.deviceMemory === "number"
        ? navigator.deviceMemory
        : 8;
    const update = () =>
      setDesktop(
        media.matches && memory > 2 && navigator.hardwareConcurrency > 2,
      );
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return desktop;
}

/** Lenis uses Motion's existing frame driver, rather than a second RAF loop. */
function SmoothScroll({ blocked }: { blocked: boolean }) {
  const instance = useRef<Lenis | null>(null);
  useAnimationFrame((time) => instance.current?.raf(time));
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.16,
      smoothWheel: true,
      syncTouch: false,
      anchors: false,
      stopInertiaOnNavigate: true,
      virtualScroll: ({ event, deltaX, deltaY }) =>
        !event.shiftKey && Math.abs(deltaY) >= Math.abs(deltaX),
    });
    instance.current = lenis;
    const focusTarget = (target: HTMLElement) => {
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
        target.addEventListener(
          "blur",
          () => target.removeAttribute("tabindex"),
          { once: true },
        );
      }
      target.focus({ preventScroll: true });
    };
    const anchorClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      )
        return;
      const url = new URL(anchor.href);
      if (
        url.origin !== location.origin ||
        url.pathname !== location.pathname ||
        url.search !== location.search ||
        !url.hash
      )
        return;
      let id: string;
      try {
        id = decodeURIComponent(url.hash.slice(1));
      } catch {
        return;
      }
      const target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      // Focus/keyboard navigation can move native scroll before its scroll event.
      // Synchronize before Lenis measures an element-relative destination.
      lenis.scrollTo(lenis.actualScroll, { immediate: true });
      // Retain normal fragment history and existing router history state.
      if (location.hash !== url.hash)
        history.pushState(history.state, "", url.hash);
      lenis.scrollTo(target, { onComplete: () => focusTarget(target) });
    };
    const cancelInertia = () =>
      lenis.scrollTo(lenis.actualScroll, { immediate: true });
    const keyboardScroll = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        ![
          "PageDown",
          "PageUp",
          "Home",
          "End",
          "ArrowDown",
          "ArrowUp",
          " ",
        ].includes(event.key)
      )
        return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          "input, textarea, select, [contenteditable], [role=slider]",
        )
      )
        return;
      // Let the browser handle the key; only release any pending wheel inertia.
      cancelInertia();
    };
    document.addEventListener("click", anchorClick);
    document.addEventListener("keydown", keyboardScroll);
    window.addEventListener("popstate", cancelInertia);
    window.addEventListener("hashchange", cancelInertia);
    return () => {
      document.removeEventListener("click", anchorClick);
      document.removeEventListener("keydown", keyboardScroll);
      window.removeEventListener("popstate", cancelInertia);
      window.removeEventListener("hashchange", cancelInertia);
      lenis.destroy();
      instance.current = null;
    };
  }, []);
  useEffect(() => {
    if (blocked) instance.current?.stop();
    else instance.current?.start();
  }, [blocked]);
  return null;
}

export function MotionProvider({
  children,
  blocked,
}: {
  children: ReactNode;
  blocked: boolean;
}) {
  // Subscribe explicitly: the installed Motion hook only snapshots this setting.
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    () => true,
  );
  const desktop = useDesktopMotion();
  const [paused, setPaused] = useState(() => {
    try {
      return localStorage.getItem("mamihub-motion-paused") === "true";
    } catch {
      return false;
    }
  });
  const enabled = !reduced && !paused;
  const toggle = () =>
    setPaused((value) => {
      try {
        localStorage.setItem("mamihub-motion-paused", String(!value));
      } catch {
        /* Storage can be unavailable. */
      }
      return !value;
    });
  useEffect(() => {
    document.documentElement.dataset.motion = enabled ? "on" : "off";
    return () => {
      delete document.documentElement.dataset.motion;
    };
  }, [enabled]);
  return (
    <MotionContext.Provider
      value={{ enabled, rich: enabled && desktop, paused, reduced, toggle }}
    >
      <LazyMotion features={domAnimation} strict>
        <MotionConfig
          reducedMotion={enabled ? "user" : "always"}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          {enabled && desktop && <SmoothScroll blocked={blocked} />}
          {children}
        </MotionConfig>
      </LazyMotion>
    </MotionContext.Provider>
  );
}
