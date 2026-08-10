"use client";

import { useState, useEffect, useCallback } from "react";
import { API_BASE } from "@/lib/api/client";

interface LoadingState {
  realPercent: number;
  ready: boolean;
}

/**
 * Tracks real asset loading + API readiness.
 * - Dev mode: fast track (800ms)
 * - Production: real tracking with 5s fallback
 */
export function useAssetLoading(): LoadingState {
  const [state, setState] = useState<LoadingState>({ realPercent: 0, ready: false });

  const track = useCallback(() => {
    const isDev = typeof window !== "undefined" &&
      (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

    // Dev mode: fast track
    if (isDev) {
      let step = 0;
      const steps = [20, 50, 75, 90, 100];
      const interval = setInterval(() => {
        if (step < steps.length) {
          setState({ realPercent: steps[step], ready: steps[step] >= 100 });
          step++;
        } else {
          clearInterval(interval);
        }
      }, 160); // ~800ms total
      return () => clearInterval(interval);
    }

    // Production mode: real tracking
    let completed = 0;
    let total = 2;
    let finished = false;

    const emit = () => {
      if (finished) return;
      const p = Math.min(100, Math.round((completed / total) * 100));
      setState({ realPercent: p, ready: p >= 100 });
    };

    const finalize = () => {
      if (finished) return;
      finished = true;
      setState({ realPercent: 100, ready: true });
    };

    // 1. Document
    if (document.readyState === "complete") {
      completed++;
    } else {
      window.addEventListener("load", () => { completed++; emit(); }, { once: true });
    }

    // 2. Images
    const imgs = Array.from(document.querySelectorAll("img"));
    total += imgs.length;
    imgs.forEach((img) => {
      if (img.complete) {
        completed++;
      } else {
        const done = () => { completed++; emit(); };
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }
    });

    // 3. API health check
    fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) })
      .then(() => { completed++; emit(); })
      .catch(() => { completed++; emit(); });

    emit();

    // 4. Fallback: 5s
    const hardStop = setTimeout(finalize, 5000);
    return () => clearTimeout(hardStop);
  }, []);

  useEffect(() => {
    const cleanup = track();
    return cleanup;
  }, [track]);

  return state;
}

if (typeof window !== "undefined") {
  (window as any).__preloadStart = Date.now();
}
