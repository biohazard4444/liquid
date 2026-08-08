"use client";

import { ToastProvider } from "@/components/ui/Toast";
import { ServicesProvider } from "./ServicesProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ServicesProvider>
      <ToastProvider>{children}</ToastProvider>
    </ServicesProvider>
  );
}
