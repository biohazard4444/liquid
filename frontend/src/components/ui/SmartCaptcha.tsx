"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    smartCaptcha?: {
      render: (container: HTMLElement, options: { sitekey: string; callback: (token: string) => void }) => number;
    };
  }
}

const SITEKEY = "ysc1_SQpL2XiA2EG4Ef0YhNjl4YkIq6d31r4r6Ryhzg5tc06dac04";

interface SmartCaptchaProps {
  onToken: (token: string | null) => void;
}

export function SmartCaptcha({ onToken }: SmartCaptchaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderCaptcha = () => {
      if (!window.smartCaptcha || !container) return;
      if (widgetIdRef.current !== null) return;

      try {
        widgetIdRef.current = window.smartCaptcha.render(container, {
          sitekey: SITEKEY,
          callback: (token: string) => {
            onToken(token);
          },
        });
      } catch {
        // Widget already rendered on this container
      }
    };

    if (window.smartCaptcha) {
      renderCaptcha();
    } else {
      const interval = setInterval(() => {
        if (window.smartCaptcha) {
          renderCaptcha();
          clearInterval(interval);
        }
      }, 200);
      return () => clearInterval(interval);
    }
  }, [onToken]);

  return (
    <div
      ref={containerRef}
      style={{ minHeight: 100 }}
      className="smart-captcha"
      data-sitekey={SITEKEY}
    />
  );
}
