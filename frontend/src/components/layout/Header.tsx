"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { X, Menu } from "lucide-react";

const navLinks = [
  { label: "О нас", href: "/about" },
  { label: "Услуги", href: "/services" },
  { label: "Контакты", href: "/contact" },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div
        className={`transition-all duration-300 backdrop-blur-xl ${
          scrolled
            ? "bg-white/90 shadow-[0_1px_12px_rgba(0,0,0,0.08)]"
            : "bg-white/50"
        }`}
      >
        <div className="mx-auto flex max-w-content items-center px-4 sm:px-6 md:px-10 h-14 sm:h-16 gap-2">

          {/* ── Mobile: Logo OR Nav ── */}
          <div className="flex items-center flex-1 min-w-0 overflow-hidden md:hidden">
            <AnimatePresence mode="wait" initial={false}>
              {!mobileOpen ? (
                <motion.div
                  key="logo"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.15 }}
                  className="shrink-0"
                >
                  <Link href="/" onClick={closeMobile}>
                    <Image src="/logo.svg" alt="LIQUID" width={80} height={20} className="h-5 w-auto shrink-0" priority />
                  </Link>
                </motion.div>
              ) : (
                <motion.nav
                  key="nav"
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center gap-0.5 min-w-0"
                >
                  {navLinks.map((link, i) => (
                    <motion.div
                      key={link.href}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.1, delay: i * 0.04 }}
                      className="shrink-0"
                    >
                      <Link
                        href={link.href}
                        onClick={closeMobile}
                        className="block px-2 py-1.5 text-[11px] font-medium uppercase tracking-tight text-ink/70 hover:text-accent transition-colors whitespace-nowrap"
                      >
                        {link.label}
                      </Link>
                    </motion.div>
                  ))}
                </motion.nav>
              )}
            </AnimatePresence>
          </div>

          {/* ── Desktop: Logo ── */}
          <div className="hidden md:flex items-center shrink-0">
            <Link href="/">
              <Image src="/logo.svg" alt="LIQUID" width={100} height={24} className="h-6 w-auto" priority />
            </Link>
          </div>

          {/* ── Desktop: Nav ── */}
          <nav className="hidden items-center gap-6 md:flex ml-auto">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium uppercase tracking-widest text-ink/60 transition-colors duration-200 hover:text-accent"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/checkout"
              className="ml-2 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition-all duration-200 hover:bg-accent-hover hover:shadow-md active:scale-95"
            >
              Заказать
            </Link>
          </nav>

          {/* ── Mobile: Right side — NEVER shrinks ── */}
          <div className="flex items-center gap-1.5 shrink-0 ml-auto md:hidden">
            <Link
              href="/checkout"
              onClick={closeMobile}
              className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white transition-all duration-200 hover:bg-accent-hover active:scale-95"
            >
              Заказать
            </Link>
            <button
              className="flex items-center justify-center w-11 h-11 rounded-lg"
              aria-label={mobileOpen ? "Закрыть меню" : "Открыть меню"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <AnimatePresence mode="wait" initial={false}>
                {mobileOpen ? (
                  <motion.div
                    key="close"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    <X className="h-5 w-5 text-ink" strokeWidth={2} />
                  </motion.div>
                ) : (
                  <motion.div
                    key="menu"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    <Menu className="h-5 w-5 text-ink" strokeWidth={2} />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          </div>

        </div>
      </div>
    </header>
  );
}
