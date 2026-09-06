"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Image from "next/image";
import { Lock, Loader2, Eye, EyeOff } from "lucide-react";
import { login } from "@/lib/admin/auth";
import { STORAGE_KEYS } from "@/constants/storage-keys";
import { ROLE } from "@/constants/statuses";

export default function LoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(true);

  // Check if already logged in — redirect by role
  useEffect(() => {
    const auth = sessionStorage.getItem(STORAGE_KEYS.AUTH);
    const role = sessionStorage.getItem(STORAGE_KEYS.ROLE);

    if (auth === "true" && role) {
      redirectByRole(role);
    } else {
      setChecking(false);
    }
  }, []);

  const redirectByRole = (role: string | null) => {
    if (role === ROLE.WORKER) {
      router.replace("/worker");
    } else {
      router.replace("/admin");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await login({ email, password });
      if (result.user?.role) {
        // Token is in httpOnly cookie — just store role for UI
        sessionStorage.setItem(STORAGE_KEYS.AUTH, "true");
        sessionStorage.setItem(STORAGE_KEYS.ROLE, result.user.role);
        redirectByRole(result.user.role);
      } else {
        setError("Неверный ответ сервера");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Ошибка авторизации";
      setError(msg.includes("401") || msg.includes("Unauthorized")
        ? "Неверный email или пароль"
        : msg);
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-accent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="rounded-2xl border border-white/40 bg-white/50 backdrop-blur-md p-8">
          <div className="mb-8 flex flex-col items-center gap-4">
            <Image src="/logo.svg" alt="LIQUID" width={144} height={48} className="h-12 w-auto" />
            <h1 className="text-h2 text-ink">Вход в систему</h1>
            <p className="text-body text-ink-light">Введите email и пароль</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <input
                type="email"
                placeholder="Эл. почта"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="touch-target w-full border-b border-muted bg-transparent py-3 text-body text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none transition-colors duration-300"
              />
            </div>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="touch-target w-full border-b border-muted bg-transparent py-3 pr-10 text-body text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none transition-colors duration-300"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                className="absolute right-0 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <p className="text-sm text-red-500">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || !email || !password}
              className="touch-target inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-caption uppercase text-white shadow-[0_2px_10px_rgba(107,182,237,0.3)] transition-all duration-300 ease-in-in hover:bg-accent-hover hover:shadow-[0_4px_16px_rgba(107,182,237,0.4)] active:scale-95 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Войти"}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
