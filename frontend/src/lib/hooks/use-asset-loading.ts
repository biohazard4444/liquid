"use client";

import { useState, useEffect, useRef } from "react";

interface LoadingState {
  realPercent: number;
  ready: boolean;
}

/**
 * Smooth simulated progress — fills 0→100 in DURATION_MS.
 * No dependency on real asset loading (avoids jerky jumps).
 * Fires ready=true when the timer completes.
 */
const DURATION_MS = 1600;

export function useAssetLoading(): LoadingState {
  const [state, setState] = useState<LoadingState>({ realPercent: 0, ready: false });
  const startRef = useRef<number>(0);

  useEffect(() => {
    startRef.current = performance.now();
    let raf: number;

    const tick = () => {
      const elapsed = performance.now() - startRef.current;
      const p = Math.min(100, (elapsed / DURATION_MS) * 100);

      setState({ realPercent: p, ready: p >= 100 });

      if (p < 100) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return state;
}
