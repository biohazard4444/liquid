"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAssetLoading } from "@/lib/hooks/use-asset-loading";
import { ACCENT_COLOR, BG_PRELOADER } from "@/constants/colors";

const PRELOADER_FILL_DELAY_MS = 30;
const PRELOADER_FADE_DELAY_MS = 150;

type Phase = "fill" | "fade";

export function Preloader({ onComplete }: { onComplete?: () => void }) {
  const { realPercent } = useAssetLoading();
  const [phase, setPhase] = useState<Phase>("fill");

  // fill → fade when loading done
  useEffect(() => {
    if (phase !== "fill") return;
    if (realPercent >= 100) {
      const t = setTimeout(() => setPhase("fade"), PRELOADER_FILL_DELAY_MS);
      return () => clearTimeout(t);
    }
  }, [phase, realPercent]);

  // fade → done
  useEffect(() => {
    if (phase !== "fade") return;
    const t = setTimeout(() => onComplete?.(), PRELOADER_FADE_DELAY_MS);
    return () => clearTimeout(t);
  }, [phase, onComplete]);

  // Body scroll lock
  useEffect(() => {
    if (phase === "fade") return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [phase]);

  const isGone = phase === "fade";

  return (
    <AnimatePresence>
      {!isGone && (
        <motion.div
          key="preloader"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
          className="fixed inset-0 z-preloader"
          style={{ backgroundColor: BG_PRELOADER }}
        >
          <div className="relative flex h-full w-full flex-col items-center justify-center">

            {/* Logo */}
            <motion.img
              src="/logo.svg"
              alt="LIQUID"
              className="h-8 w-auto mb-4"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />

            {/* Line */}
            <div
              className="relative overflow-hidden rounded-full"
              style={{ width: "min(22rem, 85vw)", height: 3 }}
            >
              <div className="absolute inset-0 rounded-full bg-gray-200" />
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ backgroundColor: ACCENT_COLOR }}
                initial={{ width: "0%" }}
                animate={{ width: `${realPercent}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
