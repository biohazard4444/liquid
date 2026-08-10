"use client";

import { useState, useEffect, useCallback } from "react";
import { API_BASE } from "@/lib/api/client";

interface LoadingState {
  realPercent: number;
  ready: boolean;
}

/**
 * Tracks real asset loading + API readiness.
 * - Minimum display: 1.2s
 * - Hard fallback: 4s
 */
export function useAssetLoading(): LoadingState {
  const [state, setState] = useState<LoadingState>({ realPercent: 0, ready: false });

  const track = useCallback(() => {
    let completed = 0;
    let total = 3; // document + API + buffer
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

    // 1. Document ready
    if (document.readyState === "complete") {
      completed++;
    } else {
      window.addEventListener("load", () => { completed++; emit(); }, { once: true });
    }

    // 2. Key images only (hero, above-fold)
    const imgs = Array.from(document.querySelectorAll("img[priority], img[fetchpriority]"));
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

    // 3. API health
    fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2000) })
      .then(() => { completed++; emit(); })
      .catch(() => { completed++; emit(); });

    emit();

    // 4. Hard fallback: 4s max
    const hardStop = setTimeout(finalize, 4000);
    return () => clearTimeout(hardStop);
  }, []);

  useEffect(() => {
    const cleanup = track();
    return cleanup;
  }, [track]);

  // Enforce minimum 1.2s display
  useEffect(() => {
    if (!state.ready) return;
    const elapsed = Date.now() - ((window as any).__preloadStart ?? 0);
    if (elapsed < 1200) {
      const t = setTimeout(() => {
        setState((prev) => ({ ...prev, ready: true }));
      }, 1200 - elapsed);
      return () => clearTimeout(t);
    }
  }, [state.ready]);

  return state;
}

if (typeof window !== "undefined") {
  (window as any).__preloadStart = Date.now();
}
