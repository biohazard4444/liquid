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
const SCRIPT_URL = "https://smartcaptcha.yandexcloud.net/captcha.js";

interface SmartCaptchaProps {
  onToken: (token: string | null) => void;
}

function loadScript(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${url}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load captcha"));
    document.head.appendChild(script);
  });
}

export function SmartCaptcha({ onToken }: SmartCaptchaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [captchaReady, setCaptchaReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let mounted = true;

    const init = async () => {
      try {
        await loadScript(SCRIPT_URL);

        if (!mounted || !container) return;

        if (window.smartCaptcha) {
          window.smartCaptcha.render(container, {
            sitekey: SITEKEY,
            callback: (token: string) => {
              onToken(token);
            },
          });
          setCaptchaReady(true);
        } else {
          throw new Error("smartCaptcha not available");
        }
      } catch (err) {
        if (mounted) {
          setError(true);
        }
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, [onToken]);

  return (
    <div className="relative" style={{ minHeight: 100 }}>
      {/* Captcha container — always rendered, hidden until ready */}
      <div
        ref={containerRef}
        className="smart-captcha"
        data-sitekey={SITEKEY}
        style={{
          opacity: captchaReady ? 1 : 0,
          transition: "opacity 0.3s ease-in-out",
        }}
      />

      {/* Spinner — shown only while captcha is loading */}
      {!captchaReady && !error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="text-center text-sm text-gray-500">
          <p className="mb-2">Не удалось загрузить проверку</p>
          <p className="text-xs text-gray-400 mb-3">Если у вас включён VPN — попробуйте отключить его</p>
          <button
            onClick={() => {
              setError(false);
              setCaptchaReady(false);
              window.location.reload();
            }}
            className="text-accent hover:underline"
          >
            Попробовать снова
          </button>
        </div>
      )}
    </div>
  );
}
