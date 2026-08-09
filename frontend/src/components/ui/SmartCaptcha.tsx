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
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (!containerRef.current || rendered) return;

    const tryRender = () => {
      if (window.smartCaptcha && containerRef.current && !rendered) {
        window.smartCaptcha.render(containerRef.current, {
          sitekey: SITEKEY,
          callback: (token: string) => {
            onToken(token);
          },
        });
        setRendered(true);
      }
    };

    if (window.smartCaptcha) {
      tryRender();
    } else {
      const interval = setInterval(() => {
        if (window.smartCaptcha) {
          tryRender();
          clearInterval(interval);
        }
      }, 200);
      return () => clearInterval(interval);
    }
  }, [onToken, rendered]);

  return (
    <div
      ref={containerRef}
      style={{ minHeight: 100 }}
      className="smart-captcha"
      data-sitekey={SITEKEY}
    />
  );
}
