"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAssetLoading } from "@/lib/hooks/use-asset-loading";
import { ACCENT_COLOR, BG_PRELOADER } from "@/constants/colors";

// ─── Phases ─────────────────────────────────────────────────────────────────

type Phase = "idle" | "fall" | "impact" | "fill" | "fade";

// ─── Smooth progress hook ───────────────────────────────────────────────────

function useSmoothProgress(realPercent: number) {
  const [visual, setVisual] = useState(0);
  const targetRef = useRef(0);
  const rafRef = useRef<number>(0);
  const lastTick = useRef(Date.now());

  useEffect(() => {
    targetRef.current = realPercent;
  }, [realPercent]);

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const dt = now - lastTick.current;
      lastTick.current = now;

      setVisual((prev) => {
        const target = targetRef.current;
        if (target >= 100) return 100;

        // Fast approach when close to target
        if (target - prev < 5) {
          return prev + (target - prev) * 0.3;
        }

        const crawlCap = 95;
        const crawlSpeed = 1.5 * (dt / 100);
        const withCrawl = Math.min(crawlCap, prev + crawlSpeed);

        const diff = target - withCrawl;
        const lerp = 0.15 * (dt / 16);
        const next = withCrawl + diff * Math.min(lerp, 0.5);

        return Math.max(prev, Math.min(next, target + 2));
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return visual;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function Preloader({ onComplete }: { onComplete?: () => void }) {
  const { realPercent } = useAssetLoading();
  const percent = useSmoothProgress(realPercent);
  const [phase, setPhase] = useState<Phase>("idle");

  // Phase: idle → fall (after drop appears)
  useEffect(() => {
    const t = setTimeout(() => setPhase("fall"), 300);
    return () => clearTimeout(t);
  }, []);

  const handleFallComplete = () => {
    if (phase === "fall") {
      setPhase("impact");
    }
  };

  // Phase: impact → fill (wait for progress to start moving)
  useEffect(() => {
    if (phase !== "impact") return;
    if (percent > 5) {
      setPhase("fill");
      return;
    }
    const t = setTimeout(() => setPhase("fill"), 150);
    return () => clearTimeout(t);
  }, [phase, percent]);

  // Phase: fill → fade (only when loading is complete)
  useEffect(() => {
    if (phase !== "fill") return;
    if (percent >= 100) {
      const t = setTimeout(() => setPhase("fade"), 100);
      return () => clearTimeout(t);
    }
  }, [phase, percent]);

  // Phase: fade → done
  useEffect(() => {
    if (phase !== "fade") return;
    const t = setTimeout(() => onComplete?.(), 300);
    return () => clearTimeout(t);
  }, [phase, onComplete]);

  // Body scroll lock
  useEffect(() => {
    if (phase === "fade") return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [phase]);

  // Hard fallback: force fade after 8s regardless (slow connections)
  useEffect(() => {
    const t = setTimeout(() => {
      setPhase((prev) => (prev !== "fade" ? "fade" : prev));
    }, 8000);
    return () => clearTimeout(t);
  }, []);

  const isGone = phase === "fade";
  const showDrop = phase === "idle" || phase === "fall";
  const showImpact = phase === "impact" || phase === "fill" || phase === "fade";
  const lineProgress = showImpact ? percent : 0;

  return (
    <AnimatePresence>
      {!isGone && (
        <motion.div
          key="preloader"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="fixed inset-0 z-preloader"
          style={{ backgroundColor: BG_PRELOADER }}
        >
          <div className="relative flex h-full w-full flex-col items-center justify-center">

            {/* ── Drop ──────────────────────────────────────────── */}
            {showDrop && (
              <motion.div
                className="absolute"
                initial={{ scale: 0, opacity: 0, y: "-30vh" }}
                animate={
                  phase === "idle"
                    ? { scale: 1, opacity: 1, y: "-30vh" }
                    : { scale: [1, 0.85, 1.1], opacity: 1, y: "0vh" }
                }
                transition={
                  phase === "idle"
                    ? { duration: 0.3, ease: [0.34, 1.3, 0.64, 1] }
                    : { duration: 0.35, ease: [0.55, 0, 1, 0.45] }
                }
                onAnimationComplete={handleFallComplete}
              >
                <svg width="20" height="30" viewBox="0 0 20 30" fill="none">
                  <path
                    d="M10 0C10 0 0 15 0 20C0 25.523 4.477 30 10 30C15.523 30 20 25.523 20 20C20 15 10 0 10 0Z"
                    fill={ACCENT_COLOR}
                  />
                </svg>
              </motion.div>
            )}

            {/* ── Logo + Line (appear on impact) ────────────────── */}
            {showImpact && (
              <div className="flex flex-col items-center gap-4">
                {/* Logo */}
                <motion.img
                  src="/logo.svg"
                  alt="LIQUID"
                  className="h-8 w-auto"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />

                {/* Straight line */}
                <div
                  className="relative overflow-hidden rounded-full"
                  style={{ width: "min(22rem, 85vw)", height: 3 }}
                >
                  {/* Background */}
                  <div className="absolute inset-0 rounded-full bg-gray-200" />
                  {/* Fill */}
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{ backgroundColor: ACCENT_COLOR }}
                    initial={{ width: "0%" }}
                    animate={{ width: `${lineProgress}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                  />
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
