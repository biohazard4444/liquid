"use client";

import { createContext, useContext, useMemo } from "react";
import { useServices } from "@/lib/hooks/useServices";
import type { Service } from "@/lib/types/service";

interface ServicesContextValue {
  services: Service[];
  loading: boolean;
  getAreaPrice: (slug: string) => number;
  getAddonPrice: (slug: string) => number;
}

const ServicesContext = createContext<ServicesContextValue | null>(null);

export function ServicesProvider({ children }: { children: React.ReactNode }) {
  const services = useServices();

  const value = useMemo(() => services, [services.services, services.loading]);

  return (
    <ServicesContext.Provider value={value}>
      {children}
    </ServicesContext.Provider>
  );
}

export function useServicesContext(): ServicesContextValue {
  const ctx = useContext(ServicesContext);
  if (!ctx) {
    throw new Error("useServicesContext must be used within ServicesProvider");
  }
  return ctx;
}
