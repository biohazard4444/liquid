// SHARED: используется и клиентским сайтом (app/checkout), и админкой (app/admin) — менять с осторожностью
import React from "react";
import { ADDON_PRICES, MIN_ORDER_PRICE } from "@shared/pricing";

// ─── Pricing Constants ──────────────────────────────────────────────────────
// Fallback prices — used when API is unavailable. Primary prices come from
// GET /api/v1/services via useServicesContext.

export const MIN_PRICE = MIN_ORDER_PRICE;

// ─── Service Pricing (fallback) ─────────────────────────────────────────────

interface ServiceOption {
  slug: string;
  title: string;
  pricePerUnit: number;
  unit: "m2" | "unit" | "fixed";
  category: "area" | "additional";
  maxQty?: number;
}

const allServices: ServiceOption[] = [
  { slug: "standard-cleaning", title: "Поддерживающая уборка (м²)", pricePerUnit: 149, unit: "m2", category: "area" },
  { slug: "deep-cleaning", title: "Генеральная уборка (м²)", pricePerUnit: 229, unit: "m2", category: "area" },
  { slug: "post-renovation", title: "Уборка после ремонта (м²)", pricePerUnit: 279, unit: "m2", category: "area" },
  { slug: "standard-window", title: "Мойка стандартных окон (шт)", pricePerUnit: ADDON_PRICES["standard-window"], unit: "unit", category: "additional", maxQty: 99 },
  { slug: "balcony-block", title: "Мойка балконного блока", pricePerUnit: ADDON_PRICES["balcony-block"], unit: "unit", category: "additional", maxQty: 99 },
  { slug: "microwave-cleaning", title: "Мойка СВЧ и духового шкафа", pricePerUnit: ADDON_PRICES["microwave-cleaning"], unit: "unit", category: "additional", maxQty: 99 },
  { slug: "fridge-cleaning", title: "Мойка холодильника", pricePerUnit: ADDON_PRICES["fridge-cleaning"], unit: "unit", category: "additional", maxQty: 99 },
  { slug: "tile-joint-cleaning", title: "Чистка межплиточных швов (м²)", pricePerUnit: ADDON_PRICES["tile-joint-cleaning"], unit: "m2", category: "additional", maxQty: 999 },
  { slug: "facade-washing", title: "Мойка фасадов (м²)", pricePerUnit: ADDON_PRICES["facade-washing"], unit: "m2", category: "additional", maxQty: 999 },
];

export const areaServices = allServices.filter((s) => s.category === "area");
export const additionalServices = allServices.filter((s) => s.category === "additional");

// ─── Names for display ──────────────────────────────────────────────────────

export const serviceNames: Record<string, string> = {
  "standard-cleaning": "Поддерживающая уборка",
  "deep-cleaning": "Генеральная уборка",
  "post-renovation": "Уборка после ремонта",
};

export const additionalServiceNames: Record<string, string> = {
  "microwave-cleaning": "Мойка СВЧ и духового шкафа",
  "fridge-cleaning": "Мойка холодильника",
  "balcony-block": "Мойка балконного блока",
  "tile-joint-cleaning": "Чистка межплиточных швов",
  "facade-washing": "Мойка фасадов",
  "standard-window": "Мойка стандартных окон",

};

// ─── Addon Icons ────────────────────────────────────────────────────────────

function MicrowaveSvg(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" fill="none" {...props}>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1">
        <path d="M13 2.5H1c-0.276142 0 -0.5 0.22386 -0.5 0.5v8c0 0.2761 0.223858 0.5 0.5 0.5h12c0.2761 0 0.5 -0.2239 0.5 -0.5V3c0 -0.27614 -0.2239 -0.5 -0.5 -0.5Z" />
        <path d="M8.5 4.5H3c-0.27614 0 -0.5 0.22386 -0.5 0.5v4c0 0.27614 0.223858 0.5 0.5 0.5h5.5c0.27614 0 0.5 -0.22386 0.5 -0.5V5c0 -0.27614 -0.22386 -0.5 -0.5 -0.5Z" />
        <path d="M11 5h0.5" />
        <path d="M11 7h0.5" />
      </g>
    </svg>
  );
}

function FridgeSvg(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" {...props}>
      <g stroke="currentColor" strokeWidth="1.5">
        <path strokeLinejoin="round" d="M17 21v1h-1v-1m-8 0v1H7v-1" />
        <path d="M20 11.5H4" />
        <path d="M4 10c0 -3.77124 0 -5.65685 1.17157 -6.82843C6.34315 2 8.22876 2 12 2c3.7712 0 5.6569 0 6.8284 1.17157C20 4.34315 20 6.22876 20 10v3c0 3.7712 0 5.6569 -1.1716 6.8284C17.6569 21 15.7712 21 12 21c-3.77124 0 -5.65685 0 -6.82843 -1.1716C4 18.6569 4 16.7712 4 13v-3Z" />
        <path strokeLinecap="round" d="M17 7v2" />
        <path strokeLinecap="round" d="M17 14v2" />
      </g>
    </svg>
  );
}

function BalconySvg(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" {...props}>
      <g transform="translate(0.000000,48.000000) scale(0.100000,-0.100000)" fill="currentColor" stroke="none">
        <path d="M97 474 c-11 -12 -8 -224 3 -224 6 0 10 17 10 38 0 28 7 45 25 62 14 13 25 28 25 33 0 5 -11 2 -25 -7 l-25 -16 0 45 0 45 55 0 55 0 0 -57 c0 -51 -4 -61 -32 -90 -36 -38 -30 -58 7 -23 l25 23 0 -26 c0 -15 5 -27 10 -27 6 0 10 17 10 38 0 32 8 45 55 92 l55 54 0 -92 c0 -57 4 -92 10 -92 7 0 10 40 8 113 l-3 112 -131 3 c-71 1 -133 -1 -137 -4z m233 -27 c0 -2 -20 -23 -45 -47 l-45 -44 0 47 0 47 45 0 c25 0 45 -1 45 -3z" />
        <path d="M22 188 c-7 -7 -12 -19 -12 -27 0 -12 3 -11 18 2 35 31 41 21 44 -70 l3 -88 165 0 165 0 3 88 c3 91 9 101 44 70 15 -13 18 -14 18 -2 0 36 -21 39 -230 39 -147 0 -209 -3 -218 -12z m128 -83 l0 -75 -30 0 -30 0 0 75 0 75 30 0 30 0 0 -75z m80 0 l0 -75 -30 0 -30 0 0 75 0 75 30 0 30 0 0 -75z m80 0 l0 -75 -30 0 -30 0 0 75 0 75 30 0 30 0 0 -75z m80 0 l0 -75 -30 0 -30 0 0 75 0 75 30 0 30 0 0 -75z" />
      </g>
    </svg>
  );
}

function TilesSvg(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" {...props}>
      <g transform="translate(0.000000,48.000000) scale(0.100000,-0.100000)" fill="currentColor" stroke="none">
        <path d="M40 460 c0 -13 -7 -20 -20 -20 -11 0 -20 -4 -20 -10 0 -5 9 -10 20 -10 18 0 20 -7 20 -85 0 -78 -2 -85 -20 -85 -11 0 -20 -4 -20 -10 0 -5 9 -10 20 -10 18 0 20 -7 20 -87 0 -75 -3 -90 -22 -110 -12 -13 -18 -26 -14 -30 4 -4 113 99 243 230 131 130 234 239 230 243 -4 4 -17 -2 -30 -14 -20 -19 -35 -22 -110 -22 -80 0 -87 2 -87 20 0 11 -4 20 -10 20 -5 0 -10 -9 -10 -20 0 -18 -7 -20 -85 -20 -78 0 -85 2 -85 20 0 11 -4 20 -10 20 -5 0 -10 -9 -10 -20 0 -18 -7 -20 -85 -20 -78 0 -85 2 -85 20 0 11 -4 20 -10 20 -5 0 -10 -9 -10 -20z m190 -125 l0 -85 -85 0 -85 0 0 85 0 85 85 0 85 0 0 -85z m170 82 c0 -1 -34 -36 -75 -77 l-75 -74 0 77 0 77 75 0 c41 0 75 -1 75 -3z m-190 -190 c0 -1 -34 -36 -75 -77 l-75 -74 0 77 0 77 75 0 c41 0 75 -1 75 -3z" />
        <path d="M420 305 l0 -55 -55 0 c-30 0 -55 -4 -55 -10 0 -5 25 -10 55 -10 l55 0 0 -85 0 -85 -85 0 -85 0 0 55 c0 30 -4 55 -10 55 -5 0 -10 -25 -10 -55 l0 -55 -55 0 c-30 0 -55 -4 -55 -10 0 -5 25 -10 55 -10 48 0 55 -2 55 -20 0 -11 5 -20 10 -20 6 0 10 9 10 20 0 18 7 20 85 20 78 0 85 -2 85 -20 0 -11 5 -20 10 -20 6 0 10 9 10 20 0 13 7 20 20 20 11 0 20 5 20 10 0 6 -9 10 -20 10 -18 0 -20 7 -20 85 0 78 2 85 20 85 11 0 20 5 20 10 0 6 -9 10 -20 10 -18 0 -20 7 -20 55 0 30 -4 55 -10 55 -5 0 -10 -25 -10 -55z" />
      </g>
    </svg>
  );
}

function BuildingSvg(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" {...props}>
      <g transform="translate(0.000000,48.000000) scale(0.100000,-0.100000)" fill="currentColor" stroke="none">
        <path d="M90 458 c-11 -13 -23 -32 -26 -43 -2 -11 -3 -108 -2 -215 l3 -195 175 0 175 0 3 195 c1 107 0 204 -2 215 -3 11 -15 30 -26 43 -19 21 -29 22 -150 22 -121 0 -131 -1 -150 -22z m288 -18 c12 -20 10 -20 -138 -20 -148 0 -150 0 -138 20 12 18 24 20 138 20 114 0 126 -2 138 -20z m22 -230 l0 -190 -59 0 -60 0 -3 41 c-6 80 -70 80 -76 0 l-3 -41 -60 0 -59 0 0 190 0 190 160 0 160 0 0 -190z m-142 -153 c3 -32 0 -37 -17 -37 -17 0 -21 6 -21 33 0 61 33 63 38 4z" />
        <path d="M112 368 c-7 -7 -12 -31 -12 -55 l0 -43 40 0 40 0 0 43 c0 45 -13 67 -40 67 -9 0 -21 -5 -28 -12z m46 -46 c3 -27 0 -32 -17 -32 -16 0 -21 6 -21 28 0 53 33 56 38 4z" />
        <path d="M212 368 c-7 -7 -12 -31 -12 -55 l0 -43 40 0 40 0 0 43 c0 45 -13 67 -40 67 -9 0 -21 -5 -28 -12z m46 -46 c3 -27 0 -32 -17 -32 -16 0 -21 6 -21 28 0 53 33 56 38 4z" />
        <path d="M312 368 c-7 -7 -12 -31 -12 -55 l0 -43 40 0 40 0 0 43 c0 45 -13 67 -40 67 -9 0 -21 -5 -28 -12z m46 -46 c3 -27 0 -32 -17 -32 -16 0 -21 6 -21 28 0 53 33 56 38 4z" />
        <path d="M112 238 c-7 -7 -12 -31 -12 -55 l0 -43 40 0 40 0 0 43 c0 45 -13 67 -40 67 -9 0 -21 -5 -28 -12z m46 -46 c3 -27 0 -32 -17 -32 -16 0 -21 6 -21 28 0 53 33 56 38 4z" />
        <path d="M212 238 c-7 -7 -12 -31 -12 -55 l0 -43 40 0 40 0 0 43 c0 45 -13 67 -40 67 -9 0 -21 -5 -28 -12z m46 -46 c3 -27 0 -32 -17 -32 -16 0 -21 6 -21 28 0 53 33 56 38 4z" />
        <path d="M312 238 c-7 -7 -12 -31 -12 -55 l0 -43 40 0 40 0 0 43 c0 45 -13 67 -40 67 -9 0 -21 -5 -28 -12z m46 -46 c3 -27 0 -32 -17 -32 -16 0 -21 6 -21 28 0 53 33 56 38 4z" />
      </g>
    </svg>
  );
}

function WindowSvg(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" {...props}>
      <g transform="translate(0.000000,48.000000) scale(0.100000,-0.100000)" fill="currentColor" stroke="none">
        <path d="M68 469 c-16 -9 -18 -31 -18 -223 0 -209 0 -214 -21 -219 -12 -3 -18 -10 -14 -16 9 -15 441 -15 450 0 4 6 -2 13 -14 16 -21 5 -21 10 -21 219 0 201 -1 214 -19 224 -25 13 -320 13 -343 -1z m162 -119 l0 -100 -80 0 -80 0 0 100 0 100 80 0 80 0 0 -100z m180 0 l0 -100 -80 0 -80 0 0 100 0 100 80 0 80 0 0 -100z m-180 -220 l0 -100 -80 0 -80 0 0 100 0 100 80 0 80 0 0 -100z m180 0 l0 -100 -80 0 -80 0 0 100 0 100 80 0 80 0 0 -100z" />
      </g>
    </svg>
  );
}

export const addonIcons: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  "microwave-cleaning": MicrowaveSvg,
  "fridge-cleaning": FridgeSvg,
  "balcony-block": BalconySvg,
  "tile-joint-cleaning": TilesSvg,
  "facade-washing": BuildingSvg,
  "standard-window": WindowSvg,
};

// ─── Cleaning Type Icons ───────────────────────────────────────────────────

function StandardCleanSvg(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="currentColor" {...props}>
      <g transform="translate(0,512) scale(0.1,-0.1)">
        <path d="M2339 4772c-60-31-105-87-119-148-5-21-10-294-10-606l0-568 350 0 350 0 0 568c0 312-5 585-10 606-14 63-59 118-119 149-53 26-59 27-222 27-163 0-168-1-220-28z"/>
        <path d="M2210 3170l0-120 350 0 350 0 0 120 0 120-350 0-350 0 0-120z"/>
        <path d="M2460 2140l0-750 100 0 100 0 0 750 0 750-100 0-100 0 0-750z"/>
        <path d="M2302 1138l3-93 255 0 255 0 3 93 3 92-261 0-261 0 3-92z"/>
        <path d="M1613 860c-63-38-68-60-71-312l-4-228 1022 0 1022 0-4 228c-3 252-8 274-71 312-31 19-57 20-947 20-890 0-916-1-947-20z"/>
      </g>
    </svg>
  );
}

function DeepCleanSvg(props: React.SVGProps<SVGSVGElement>) {
  // Mop / bucket
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M6 10h12l-1 12H7L6 10z" />
      <path d="M9 10V6a3 3 0 0 1 6 0v4" />
      <path d="M4 10h16" />
      <path d="M8 14h1M11 13h2M15 14h1" />
    </svg>
  );
}

function RenovationSvg(props: React.SVGProps<SVGSVGElement>) {
  // Paint roller
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="5" y="5" width="14" height="8" rx="2" />
      <path d="M12 13v3" />
      <path d="M12 16l-4 5" />
      <path d="M12 16l4 5" />
      <path d="M8 18.5h4" />
    </svg>
  );
}

export const areaServiceIcons: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  "standard-cleaning": StandardCleanSvg,
  "deep-cleaning": DeepCleanSvg,
  "post-renovation": RenovationSvg,
};
