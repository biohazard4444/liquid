"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    ym?: (id: number, method: string, ...args: unknown[]) => void;
  }
}

const YM_ID = Number(process.env.NEXT_PUBLIC_YM_ID) || 0;

export function YandexMetrika() {
  useEffect(() => {
    if (!YM_ID) return;

    // Initialize Metrika
    (function (m: Document, e: string, t: string, r: string, k?: string) {
      const a = (m as any).createElement(e);
      const mEl = m.getElementsByTagName(e)[0];
      a.async = 1;
      a.src = t;
      mEl?.parentNode?.insertBefore(a, mEl);
    })(document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

    if (typeof window !== "undefined") {
      (window as any).ym?.(YM_ID, "init", {
        clickmap: true,
        trackLinks: true,
        accurateTrackBounce: true,
        webvisor: true,
        scrollmap: true,
      });
    }
  }, []);

  return null;
}
