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

    // Initialize Metrika counter queue
    (function (m: Document, e: string, t: string, r: string, k?: string) {
      const a = (m as any).createElement(e);
      const mEl = m.getElementsByTagName(e)[0];
      a.async = 1;
      a.src = t;
      mEl?.parentNode?.insertBefore(a, mEl);
    })(document, "script", "https://mc.yandex.ru/metrika/tag.js?id=" + YM_ID, "ym");

    // Wait for script to load before calling init
    const waitForYm = setInterval(() => {
      if (typeof window !== "undefined" && window.ym) {
        clearInterval(waitForYm);
        window.ym(YM_ID, "init", {
          ssr: true,
          clickmap: true,
          trackLinks: true,
          accurateTrackBounce: true,
          webvisor: true,
          scrollmap: true,
          ecommerce: "dataLayer",
          referrer: document.referrer,
          url: location.href,
        });
      }
    }, 100);

    // Safety timeout — stop waiting after 5 seconds
    setTimeout(() => clearInterval(waitForYm), 5000);

    return () => clearInterval(waitForYm);
  }, []);

  // noscript fallback for Metrika
  return (
    <noscript>
      <div>
        <img
          src={`https://mc.yandex.ru/watch/${YM_ID}`}
          style={{ position: "absolute", left: -9999 }}
          alt=""
        />
      </div>
    </noscript>
  );
}
