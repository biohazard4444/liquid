"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function isMobile(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth < 768
  );
}

const NO_SMOOTH_SCROLL_PATHS = ["/admin", "/worker"];

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<any>(null);
  const pathname = usePathname();

  const skipScroll = NO_SMOOTH_SCROLL_PATHS.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (isMobile() || skipScroll) return;

    let rafId: number;
    let destroyed = false;

    import("lenis").then(({ default: Lenis }) => {
      if (destroyed) return;
      const lenis = new Lenis({
        duration: 1.2,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        touchMultiplier: 2,
      });

      lenisRef.current = lenis;

      function raf(time: number) {
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      }

      rafId = requestAnimationFrame(raf);
    }).catch(() => {});

    return () => {
      destroyed = true;
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      if (rafId!) cancelAnimationFrame(rafId);
    };
  }, [skipScroll]);

  return <>{children}</>;
}
