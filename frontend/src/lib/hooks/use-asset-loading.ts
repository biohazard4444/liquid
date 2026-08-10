"use client";

import { useState, useEffect, useCallback } from "react";
import { API_BASE } from "@/lib/api/client";

interface LoadingState {
  realPercent: number;
  ready: boolean;
}

/**
 * Tracks real asset loading + API readiness.
 * - Minimum display: 1.5s
 * - Hard fallback: 5s
 */
export function useAssetLoading(): LoadingState {
  const [state, setState] = useState<LoadingState>({ realPercent: 0, ready: false });

  const track = useCallback(() => {
    let completed = 0;
    let total = 2; // 1 for document + 1 for API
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

    // 3. Background images
    const bgs = Array.from(document.querySelectorAll("[style*='background-image']"));
    total += bgs.length;
    bgs.forEach((el) => {
      const m = (el as HTMLElement).style.backgroundImage.match(/url\(["']?(.+?)["']?\)/);
      if (m) {
        const img = new Image();
        img.onload = () => { completed++; emit(); };
        img.onerror = () => { completed++; emit(); };
        img.src = m[1];
      } else {
        completed++;
      }
    });

    // 4. API health check (skip on localhost for faster dev experience)
    const isDev = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (isDev) {
      completed++;
    } else {
      fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) })
        .then(() => { completed++; emit(); })
        .catch(() => { completed++; emit(); }); // Count even on error
    }

    emit();

    // 5. Fallback: 5s
    const hardStop = setTimeout(finalize, 5000);
    return () => clearTimeout(hardStop);
  }, []);

  useEffect(() => {
    const cleanup = track();
    return cleanup;
  }, [track]);

  // Enforce minimum 1.5s
  useEffect(() => {
    if (!state.ready) return;
    const elapsed = Date.now() - ((window as any).__preloadStart ?? 0);
    if (elapsed < 1500) {
      const t = setTimeout(() => {
        setState((prev) => ({ ...prev, ready: true }));
      }, 1500 - elapsed);
      return () => clearTimeout(t);
    }
  }, [state.ready]);

  return state;
}

if (typeof window !== "undefined") {
  (window as any).__preloadStart = Date.now();
}
