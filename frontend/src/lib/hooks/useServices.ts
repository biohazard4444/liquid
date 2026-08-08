"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api/client";
import type { Service } from "@/lib/types/service";
import { areaServices, additionalServices } from "@/constants/calculator-data";

interface UseServicesResult {
  services: Service[];
  loading: boolean;
  getAreaPrice: (slug: string) => number;
  getAddonPrice: (slug: string) => number;
}

export function useServices(): UseServicesResult {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    api
      .get<Service[]>("/services")
      .then((data) => {
        if (!cancelled) setServices(data);
      })
      .catch(() => {
        // Fallback: keep empty array, static prices will be used
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const getAreaPrice = useCallback(
    (slug: string): number => {
      // Try API data first
      const apiService = services.find((s) => s.slug === slug);
      if (apiService) {
        const rules = apiService.pricingRules as Record<string, unknown> | null;
        if (rules && typeof rules.pricePerUnit === "number") {
          return rules.pricePerUnit;
        }
        const parsed = parseFloat(apiService.basePrice);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
      // Fallback to static data
      const fallback = areaServices.find((s) => s.slug === slug);
      return fallback?.pricePerUnit ?? 0;
    },
    [services]
  );

  const getAddonPrice = useCallback(
    (slug: string): number => {
      // Try API data first
      const apiService = services.find((s) => s.slug === slug);
      if (apiService) {
        const rules = apiService.pricingRules as Record<string, unknown> | null;
        if (rules && typeof rules.pricePerUnit === "number") {
          return rules.pricePerUnit;
        }
        const parsed = parseFloat(apiService.basePrice);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
      // Fallback to static data
      const fallback = additionalServices.find((s) => s.slug === slug);
      return fallback?.pricePerUnit ?? 0;
    },
    [services]
  );

  return { services, loading, getAreaPrice, getAddonPrice };
}
