"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield } from "lucide-react";
import { SmartCaptcha } from "./SmartCaptcha";
import { STORAGE_KEYS } from "../../constants/storage-keys";

export function CaptchaGate({ children }: { children: React.ReactNode }) {
  const [verified, setVerified] = useState<boolean | null>(null);

  useEffect(() => {
    // Skip captcha when no sitekey is configured
    if (!process.env.NEXT_PUBLIC_CAPTCHA_SITEKEY) {
      setVerified(true);
      return;
    }
    // Skip captcha on localhost for dev convenience
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
      setVerified(true);
      return;
    }
    const token = localStorage.getItem(STORAGE_KEYS.CAPTCHA_VERIFIED);
    setVerified(!!token);
  }, []);

  const handleVerified = (token: string | null) => {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.CAPTCHA_VERIFIED, "1");
      setVerified(true);
    }
  };

  if (verified === null) return null;

  if (verified) return <>{children}</>;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-white"
      >
        <div className="flex flex-col items-center gap-6 px-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-light">
            <Shield className="h-8 w-8 text-accent" />
          </div>
          <div>
            <h1 className="mb-2 text-xl font-semibold text-ink">LIQUID</h1>
            <p className="text-sm text-ink-light">Подтвердите, что вы не робот</p>
          </div>
          <SmartCaptcha onToken={handleVerified} />
          <p className="text-xs text-gray-400">Если капча не загружается — отключите VPN</p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
