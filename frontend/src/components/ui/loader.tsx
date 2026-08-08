"use client";

import { Loader2 } from "lucide-react";

function Loader({ size = "md", className = "" }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const sizeMap = { sm: "h-4 w-4", md: "h-8 w-8", lg: "h-12 w-12" };
  return (
    <Loader2
      className={`animate-spin text-accent ${sizeMap[size]} ${className}`}
    />
  );
}

function PageLoader({ text = "Загрузка..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-32">
      <Loader size="lg" />
      <p className="text-sm text-ink-faint animate-pulse">{text}</p>
      {/* Skeleton card placeholder */}
      <div className="mt-4 w-full max-w-sm space-y-3 rounded-2xl border border-white/40 bg-white/50 p-6 backdrop-blur-md">
        <div className="h-4 w-3/4 rounded-full bg-muted/50 animate-pulse" />
        <div className="h-3 w-1/2 rounded-full bg-muted/50 animate-pulse" />
        <div className="h-3 w-2/3 rounded-full bg-muted/50 animate-pulse" />
        <div className="mt-4 h-px bg-muted/50" />
        <div className="h-3 w-full rounded-full bg-muted/50 animate-pulse" />
        <div className="h-3 w-4/5 rounded-full bg-muted/50 animate-pulse" />
      </div>
    </div>
  );
}

export { PageLoader };
