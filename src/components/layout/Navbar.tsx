"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, LayoutDashboard, LogOut, MapPin, Menu, User, X } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { NotificationBell } from "@/components/layout/NotificationBell";

const NAV_LINKS = [
  { label: "Beranda", href: "/" },
  { label: "Cari Kos", href: "/explore" },
  { label: "Perhitungan SAW", href: "/saw" },
];

interface NavbarProps {
  totalKos?: number;
}

export function Navbar({ totalKos }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const { data: session } = useSession();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const role = (session?.user as { role?: string } | undefined)?.role;

  const dashboardLink = role === "ADMIN" ? "/admin" : "/dashboard";

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="w-full flex flex-col z-50 sticky top-0">
      {/* Top utility bar: info kampus & status data katalog */}
      <div className="hidden md:flex bg-brand-900 text-white/85 h-8 items-center justify-between px-4 lg:px-8 text-[11px] tracking-[0.02em]">
        <p>
          Data katalog <span className="font-semibold text-white">{totalKos ?? "…"} kos</span> sekitar kampus UBSI
          Margonda, Depok
        </p>
        <Link href="/saw" className="hover:text-white underline-offset-2 hover:underline">
          Perhitungan SAW terbuka untuk publik
        </Link>
      </div>

      {/* Header utama */}
      <div className="bg-canvas/95 backdrop-blur border-b border-line h-16 flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 flex-shrink-0" aria-label="KosRank - Beranda">
            <span className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center">
              <MapPin className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display font-extrabold text-[19px] tracking-[-0.02em] text-ink-900">
              Kos<span className="text-brand-600">Rank</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-7" aria-label="Navigasi utama">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`relative h-16 flex items-center text-[12px] font-semibold uppercase tracking-[0.07em] transition-colors ${
                  isActive(link.href) ? "text-ink-900" : "text-ink-500 hover:text-ink-900"
                }`}
              >
                {link.label}
                {isActive(link.href) && (
                  <span aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600" />
                )}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {session && <NotificationBell />}
          {!session ? (
            <Link
              href="/auth/login"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-brand-600 text-white text-[12px] font-semibold hover:bg-brand-700 transition-colors"
            >
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              Masuk / Daftar
            </Link>
          ) : (
            <div className="relative">
              <button
                onClick={() => setDropOpen(!dropOpen)}
                aria-label="Menu akun"
                aria-expanded={dropOpen}
                className="flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-line bg-white text-[12px] font-semibold text-ink-900 hover:border-brand-600 transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 text-ink-500" aria-hidden="true" />
                <span className="hidden sm:inline max-w-[120px] truncate">{session.user?.name?.split(" ")[0]}</span>
                <ChevronDown className="w-3.5 h-3.5 text-ink-500" aria-hidden="true" />
              </button>

              <AnimatePresence>
                {dropOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setDropOpen(false)} />
                    <motion.div
                      initial={reduce ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? undefined : { opacity: 0, y: 6 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl border border-line shadow-[0_12px_32px_rgba(37,52,69,0.12)] py-2 z-40 text-ink-900"
                    >
                      <div className="px-4 py-2 border-b border-line mb-1.5">
                        <p className="text-[13px] font-semibold truncate">{session.user?.name}</p>
                        <p className="text-[10px] text-ink-500 font-semibold uppercase mt-0.5 tracking-[0.08em]">
                          {role === "ADMIN" ? "Admin" : "Pencari Kos"}
                        </p>
                      </div>

                      <div className="px-1.5 space-y-0.5">
                        <Link
                          href={dashboardLink}
                          onClick={() => setDropOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-[13px] rounded-lg hover:bg-surface-tint hover:text-brand-700 transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 text-ink-500" aria-hidden="true" />
                          <span>Dashboard</span>
                        </Link>

                        <Link
                          href="/profile"
                          onClick={() => setDropOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-[13px] rounded-lg hover:bg-surface-tint hover:text-brand-700 transition-colors"
                        >
                          <User className="w-4 h-4 text-ink-500" aria-hidden="true" />
                          <span>Profil Saya</span>
                        </Link>

                        <div className="h-px bg-line my-1.5" />

                        <button
                          onClick={() => {
                            setDropOpen(false);
                            signOut({ callbackUrl: "/" });
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-red-700 hover:bg-red-50 rounded-lg transition-colors text-left cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" aria-hidden="true" />
                          <span>Keluar</span>
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            onClick={() => setOpen(!open)}
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            className="lg:hidden p-2 -mr-2 rounded-lg text-ink-900 hover:bg-surface-muted transition-colors flex items-center justify-center cursor-pointer"
          >
            {open ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden absolute top-full inset-x-0 border-b border-line bg-canvas text-ink-900 px-4 py-3 flex flex-col gap-1 shadow-[0_16px_40px_rgba(37,52,69,0.12)]"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-[13px] font-semibold py-2.5 px-3 rounded-lg transition-colors ${
                  isActive(link.href) ? "bg-surface-tint text-brand-700" : "hover:bg-surface-muted"
                }`}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}

            <div className="h-px bg-line my-1.5" />

            {!session ? (
              <Link
                href="/auth/login"
                className="text-[13px] font-semibold py-2.5 px-3 rounded-lg bg-brand-600 text-white text-center"
                onClick={() => setOpen(false)}
              >
                Masuk / Daftar
              </Link>
            ) : (
              <>
                <Link
                  href={dashboardLink}
                  className="text-[13px] font-semibold py-2.5 px-3 hover:bg-surface-muted rounded-lg"
                  onClick={() => setOpen(false)}
                >
                  Dashboard
                </Link>
                <Link
                  href="/profile"
                  className="text-[13px] font-semibold py-2.5 px-3 hover:bg-surface-muted rounded-lg"
                  onClick={() => setOpen(false)}
                >
                  Profil Saya
                </Link>
                <button
                  onClick={() => {
                    setOpen(false);
                    signOut({ callbackUrl: "/" });
                  }}
                  className="text-left text-[13px] font-semibold py-2.5 px-3 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  Keluar
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
