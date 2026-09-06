"use client";

import { useRouter } from "next/navigation";
import { WorkerOrders } from "@/components/worker/WorkerOrders";
import { WorkerStats } from "@/components/worker/WorkerStats";
import { useAuthCheck } from "@/lib/hooks/useAuthCheck";
import { ROLE } from "@/constants/statuses";
import Link from "next/link";
import Image from "next/image";
import { LogOut } from "lucide-react";

export default function WorkerClient() {
  const router = useRouter();
  const { isAuth, checking, handleLogout } = useAuthCheck({
    allowedRoles: [ROLE.WORKER],
    redirectTo: "/admin",
  });

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-accent" />
      </div>
    );
  }

  if (!isAuth) {
    router.replace("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-surface">
      {/* Top bar */}
      <header className="sticky top-0 z-50 flex items-center justify-between bg-white/80 backdrop-blur-xl px-4 py-3 shadow-[0_1px_12px_rgba(0,0,0,0.04)]">
        <Link href="/worker" className="flex items-center gap-2">
          <Image src="/logo.svg" alt="LIQUID" width={96} height={32} className="h-8 w-auto" />
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-ink-light transition-all hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" />
          Выйти
        </button>
      </header>

      {/* Content */}
      <main className="px-4 py-6 space-y-6">
        <WorkerOrders />
        <div className="border-t border-gray-200" />
        <WorkerStats />
      </main>
    </div>
  );
}
