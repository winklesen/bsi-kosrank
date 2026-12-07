"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";

const AREA_LINKS = [
  { label: "Beji", href: "/explore?lokasi=Beji" },
  { label: "Cinere", href: "/explore?lokasi=Cinere" },
  { label: "Cimanggis", href: "/explore?lokasi=Cimanggis" },
  { label: "Limo", href: "/explore?lokasi=Limo" },
];

export function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="w-full bg-brand-900 text-white flex flex-col mt-auto">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8 w-full">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 text-left">
          <div className="col-span-2 md:col-span-1">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-bold text-lg mb-3"
              aria-label="KosRank - Beranda"
            >
              <span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                <MapPin className="w-4 h-4 text-brand-500" aria-hidden="true" />
              </span>
              <span className="font-display font-extrabold tracking-[-0.02em]">
                Kos<span className="text-brand-500">Rank</span>
              </span>
            </Link>
            <p className="text-[12px] text-white/65 leading-relaxed max-w-xs">
              Sistem pendukung keputusan pemilihan kos di sekitar UBSI Margonda dengan metode Simple Additive
              Weighting (SAW) yang transparan.
            </p>
            <p className="text-[12px] text-white/45 mt-4">Depok, Jawa Barat</p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-[13px] mb-3 text-white">Navigasi</h4>
            <ul className="space-y-2 text-[12px] text-white/65">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-white transition-colors">
                  Cari Kos
                </Link>
              </li>
              <li>
                <Link href="/auth/login" className="hover:text-white transition-colors">
                  Masuk Akun
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-[13px] mb-3 text-white">Area Populer</h4>
            <ul className="space-y-2 text-[12px] text-white/65">
              {AREA_LINKS.map((area) => (
                <li key={area.label}>
                  <Link href={area.href} className="hover:text-white transition-colors">
                    {area.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-[13px] mb-3 text-white">Transparansi</h4>
            <ul className="space-y-2 text-[12px] text-white/65">
              <li>
                <Link href="/saw" className="hover:text-white transition-colors">
                  Metode SAW (5 Kriteria)
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-white transition-colors">
                  Ranking Global Kos
                </Link>
              </li>
              <li>Skor dihitung ulang langsung dari data</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/50">
          <div>© 2026 KosRank. Tugas Akhir Sistem Pendukung Keputusan.</div>
          <button
            onClick={scrollToTop}
            className="text-[11px] font-semibold text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            Kembali ke Atas ↑
          </button>
        </div>
      </div>

      {/* Watermark tipografi besar, subtle */}
      <div aria-hidden="true" className="relative overflow-hidden select-none pointer-events-none">
        <p className="font-display font-extrabold text-[24vw] md:text-[15rem] leading-[0.75] tracking-[-0.04em] text-white/[0.05] text-center translate-y-[0.16em]">
          KOSRANK
        </p>
      </div>
    </footer>
  );
}
