"use client";

import { useState, useCallback, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Preloader } from "@/components/ui/preloader";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { registerServiceWorker } from "@/lib/sw-register";

const STORAGE_KEY = "introPlayed";
const NAV_KEY = "navigating";

export function ClientShell({ children }: { children: React.ReactNode }) {
  const [showPreloader, setShowPreloader] = useState(true);
  const pathname = usePathname();

  // Register Service Worker and play the custom sound while this page is open.
  useEffect(() => {
    registerServiceWorker();

    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data?.type !== "LIQUID_PUSH_RECEIVED") return;

      const audio = new Audio("/notification.mp3");
      audio.volume = 0.8;
      void audio.play().catch(() => {
        // Browsers can block autoplay until the visitor has interacted with the page.
      });
    };

    navigator.serviceWorker?.addEventListener("message", handleServiceWorkerMessage);
    return () => {
      navigator.serviceWorker?.removeEventListener("message", handleServiceWorkerMessage);
    };
  }, []);

  useEffect(() => {
    // On localhost (dev), always show preloader for testing
    const isDev = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

    if (isDev) {
      // Clear any stale session keys on dev
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(NAV_KEY);
      setShowPreloader(true);
      return;
    }

    // Check if this is a hard reload (no "navigating" flag = fresh load)
    const isNavigating = sessionStorage.getItem(NAV_KEY);

    if (isNavigating) {
      // SPA navigation → skip preloader
      setShowPreloader(false);
    } else {
      // Hard reload or fresh visit → scroll to top
      window.scrollTo(0, 0);
      // Check if already played this session
      if (sessionStorage.getItem(STORAGE_KEY)) {
        setShowPreloader(false);
      }
    }

    // Set navigating flag for future SPA transitions
    sessionStorage.setItem(NAV_KEY, "1");

    // Clear navigating flag on page unload (so hard reload detects fresh load)
    const handleUnload = () => sessionStorage.removeItem(NAV_KEY);
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [pathname]);

  const handleComplete = useCallback(() => {
    sessionStorage.setItem(STORAGE_KEY, "1");
    setShowPreloader(false);
  }, []);

  return (
    <>
      <SmoothScroll>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: showPreloader ? 0 : 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className={showPreloader ? "pointer-events-none" : ""}
        >
          {children}
        </motion.div>
      </SmoothScroll>

      <AnimatePresence>
        {showPreloader && (
          <Preloader key="preloader" onComplete={handleComplete} />
        )}
      </AnimatePresence>
    </>
  );
}
