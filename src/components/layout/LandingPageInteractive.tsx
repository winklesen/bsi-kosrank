"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { ArrowUpRight, Calculator, ChevronDown, Database, MapPin, RefreshCw, Search } from "lucide-react";
import { KosCard } from "@/components/cards/KosCard";
import { KosMiniMap, type MiniMapPoint } from "@/components/KosMiniMap";
import { Reveal } from "@/components/Reveal";

export interface LandingKosItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  roomSize: string;
  address: string;
  campus: string;
  genderType: string;
  latitude: number;
  longitude: number;
  score: number;
  distanceMeters: number;
  image: string | null;
}

export interface LandingCriteria {
  code: string;
  name: string;
  weight: number;
  attribute: string;
}

interface LandingPageInteractiveProps {
  initialKos: LandingKosItem[];
  totalKos: number;
  criteria: LandingCriteria[];
}

const UBSI = { lat: -6.3685, lng: 106.8335, label: "UBSI Margonda" };

const CHIP_LOKASI = ["Beji", "Cinere", "Cimanggis", "Limo", "Pancoran Mas", "Sukmajaya"];

const PILLARS = [
  {
    icon: Database,
    title: "Data riil, bukan data dummy",
    detail: "Katalog diambil dari data kos asli sekitar Depok, lengkap dengan harga dan fasilitasnya.",
  },
  {
    icon: Calculator,
    title: "Metode SPK SAW transparan",
    detail: "Bobot, normalisasi, dan ranking bisa ditelusuri langkah demi langkah oleh siapa saja.",
  },
  {
    icon: MapPin,
    title: "Jarak & fasilitas UBSI",
    detail: "Titik acuan kampus UBSI Margonda menjadi dasar perhitungan skor jarak setiap kos.",
  },
];

const heroVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};

const heroItem: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

const gridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const gridItem: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

export default function LandingPageInteractive({
  initialKos,
  totalKos,
  criteria,
}: LandingPageInteractiveProps) {
  const [chipAktif, setChipAktif] = useState("");
  const [openKriteria, setOpenKriteria] = useState<number | null>(0);
  const reduce = useReducedMotion();

  const areaKos = (k: LandingKosItem) => k.address.split(",")[0].trim();

  const kosChip = useMemo(
    () => (chipAktif ? initialKos.filter((k) => areaKos(k) === chipAktif) : initialKos).slice(0, 10),
    [chipAktif, initialKos]
  );

  const terdekat = useMemo(
    () => [...initialKos].sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 4),
    [initialKos]
  );

  const mapPoints: MiniMapPoint[] = terdekat.map((k) => ({
    name: k.name.length > 22 ? `${k.name.slice(0, 22)}...` : k.name,
    lat: k.latitude,
    lng: k.longitude,
    distanceMeters: k.distanceMeters,
  }));

  // Tiga kartu unggulan: peringkat 1 SAW, jarak terdekat, dan skor terbaik per rupiah.
  const showcase = useMemo(() => {
    const picks: { kos: LandingKosItem; badge: string; badgeClass: string }[] = [];
    const used = new Set<string>();
    const tryAdd = (
      kos: LandingKosItem | undefined,
      badge: string,
      badgeClass: string
    ) => {
      if (kos && !used.has(kos.id)) {
        used.add(kos.id);
        picks.push({ kos, badge, badgeClass });
      }
    };

    const urut = [...initialKos];
    tryAdd(urut[0], "RANK #1", "bg-brand-600 text-white");
    tryAdd(
      [...urut].sort((a, b) => a.distanceMeters - b.distanceMeters)[0],
      "TERDEKAT KAMPUS",
      "bg-brand-900 text-white"
    );
    tryAdd(
      [...urut].sort((a, b) => b.score / b.price - a.score / a.price)[0],
      "BEST VALUE",
      "bg-white text-ink-900 border border-line"
    );
    return picks;
  }, [initialKos]);

  const motionProps = reduce ? { initial: false as const } : { initial: "hidden" as const };

  return (
    <div className="flex flex-col font-sans text-ink-900 bg-canvas">
      {/* Hero editorial asimetris */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-4 w-full">
        <div className="grid lg:grid-cols-[1.15fr_340px] gap-10 lg:gap-16 items-center">
          <motion.div
            {...motionProps}
            animate={reduce ? undefined : "show"}
            variants={heroVariants}
            className="pt-2"
          >
            <motion.h1
              variants={heroItem}
              className="font-display font-extrabold uppercase text-[38px] sm:text-[52px] xl:text-[60px] leading-[0.98] tracking-[-0.025em] text-ink-900"
            >
              Temukan kos terbaik di sekitar{" "}
              <span className="text-brand-600">UBSI Margonda</span>
            </motion.h1>
            <motion.p variants={heroItem} className="text-[15px] text-ink-500 leading-relaxed mt-5 max-w-lg">
              {totalKos} kos terdata diperingkat dengan metode Simple Additive Weighting: harga, fasilitas,
              jarak kampus, ukuran ruangan, dan rating.
            </motion.p>

            <motion.form
              variants={heroItem}
              action="/explore"
              method="GET"
              className="mt-7 flex items-center max-w-lg bg-white border border-line rounded-full p-1.5 pl-5 focus-within:border-brand-600 transition-colors"
            >
              <Search className="w-4.5 h-4.5 text-ink-500 mr-2.5 flex-shrink-0" aria-hidden="true" />
              <input
                type="text"
                name="lokasi"
                placeholder="Cari area, kecamatan, atau nama kos..."
                aria-label="Cari area, kecamatan, atau nama kos"
                className="flex-1 text-[14px] text-ink-900 placeholder:text-ink-500 outline-none bg-transparent min-w-0"
              />
              <button
                type="submit"
                className="h-10 px-5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-[13px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer flex-shrink-0"
              >
                Cari
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </motion.form>

            <motion.div variants={heroItem} className="flex flex-wrap gap-x-6 gap-y-2 mt-7 text-[12px] text-ink-500">
              <span>
                <span className="font-display font-bold text-ink-900">{totalKos}</span> kos terdata
              </span>
              <span>
                <span className="font-display font-bold text-ink-900">{criteria.length || 5}</span> kriteria SAW
              </span>
              <span>
                <Link href="/saw" className="font-semibold text-brand-700 hover:underline underline-offset-2">
                  Lihat cara menghitungnya
                </Link>
              </span>
            </motion.div>
          </motion.div>

          {/* Kartu titik acuan (data nyata) */}
          <motion.div
            {...motionProps}
            animate={reduce ? undefined : "show"}
            variants={heroVariants}
          >
            <motion.div variants={heroItem} className="bg-brand-900 text-white rounded-xl p-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand-500">Titik Acuan</p>
              <p className="font-display font-extrabold text-[20px] tracking-[-0.01em] mt-1.5">UBSI Margonda</p>
              <p className="text-[12px] text-white/60">Depok, Jawa Barat</p>
              <div className="border-t border-white/10 mt-5 pt-4 space-y-3">
                <div className="flex items-center gap-2.5 text-[13px]">
                  <Database className="w-4 h-4 text-brand-500 flex-shrink-0" aria-hidden="true" />
                  <span className="font-display font-bold">{totalKos}</span>
                  <span className="text-white/65">kos terdata</span>
                </div>
                <div className="flex items-center gap-2.5 text-[13px]">
                  <Calculator className="w-4 h-4 text-brand-500 flex-shrink-0" aria-hidden="true" />
                  <span className="font-display font-bold">{criteria.length || 5}</span>
                  <span className="text-white/65">kriteria berbobot</span>
                </div>
                <div className="flex items-center gap-2.5 text-[13px]">
                  <RefreshCw className="w-4 h-4 text-brand-500 flex-shrink-0" aria-hidden="true" />
                  <span className="text-white/65">Ranking dihitung live dari data</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Showcase Top 3: baris tiga kartu di bawah hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-12 w-full">
        <h2 className="sr-only">Tiga kos teratas ranking SAW</h2>
        <motion.div
          {...motionProps}
          animate={reduce ? undefined : "show"}
          variants={heroVariants}
          className="grid sm:grid-cols-3 gap-4"
        >
          {showcase.map(({ kos, badge, badgeClass }) => (
            <motion.div key={kos.id} variants={heroItem}>
              <Link
                href={`/kos/${kos.slug}`}
                className="group block h-full bg-white border border-line rounded-xl overflow-hidden transition-all duration-200 hover:border-brand-600/70 hover:shadow-[0_12px_32px_rgba(37,52,69,0.10)]"
              >
                <div className="relative aspect-[4/3] bg-surface-tint overflow-hidden">
                  {kos.image ? (
                    <img
                      src={kos.image}
                      alt={`Foto ${kos.name}`}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-ink-500/50">
                      <MapPin className="w-8 h-8" aria-hidden="true" />
                    </div>
                  )}
                  <span
                    className={`absolute top-2.5 left-2.5 text-[10px] font-bold tracking-[0.06em] px-2 py-1 rounded-md ${badgeClass}`}
                  >
                    {badge}
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 w-7 h-7 rounded-full bg-white border border-line flex items-center justify-center text-ink-900 transition-colors group-hover:bg-brand-600 group-hover:text-white group-hover:border-brand-600">
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    {areaKos(kos)}
                  </p>
                  <p className="font-display font-semibold text-[14px] text-ink-900 truncate mt-0.5">
                    {kos.name}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[11px] font-bold text-brand-700">
                      Cocok {Math.round(kos.score * 100)}%
                    </span>
                    <span className="font-display font-bold text-[14px] text-ink-900">
                      Rp{kos.price.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
          {showcase.length === 0 && (
            <p className="col-span-full text-[13px] text-ink-500">
              Belum ada kos terdata. Jalankan seeder untuk mengisi katalog.
            </p>
          )}
        </motion.div>
      </section>

      {/* Band nilai: 3 pilar di atas permukaan gelap */}
      <section className="bg-brand-900 text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
          <div className="grid md:grid-cols-3 gap-4">
            {PILLARS.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.08} y={20}>
                <div className="border border-white/15 rounded-xl p-6 bg-white/[0.03] h-full">
                  <p.icon className="w-5 h-5 text-brand-500" aria-hidden="true" />
                  <h3 className="font-display font-semibold text-[15px] mt-3">{p.title}</h3>
                  <p className="text-[12.5px] text-white/65 leading-relaxed mt-1.5">{p.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Split: peta sekitar kampus + akordeon kriteria SAW */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-start">
          <div className="lg:sticky lg:top-28">
            <Kicker tag="Transparansi" />
            <h2 className="font-display font-extrabold uppercase text-[26px] sm:text-[32px] leading-[1.02] tracking-[-0.02em] text-ink-900 mt-3">
              Kos sekitar kampus, dalam sekali pandang
            </h2>
            <p className="text-[13.5px] text-ink-500 leading-relaxed mt-3 max-w-md">
              Empat kos dengan jarak terdekat dari titik acuan UBSI Margonda. Jarak ini menjadi salah satu
              kriteria penilaian dalam metode SAW.
            </p>
            <div className="mt-5">
              <KosMiniMap center={UBSI} points={mapPoints} />
            </div>
          </div>

          <div>
            <Kicker tag="Cara Kerja" />
            <h2 className="font-display font-extrabold uppercase text-[26px] sm:text-[32px] leading-[1.02] tracking-[-0.02em] text-ink-900 mt-3">
              Kriteria penilaian SAW
            </h2>
            <p className="text-[13.5px] text-ink-500 leading-relaxed mt-3 max-w-md">
              Setiap kriteria punya bobot dan atribut. Bobot dipakai saat mengalikan matriks ternormalisasi;
              atribut menentukan arah normalisasinya.
            </p>

            <div className="mt-6 border-t border-line">
              {criteria.map((c, i) => {
                const open = openKriteria === i;
                return (
                  <div key={c.code} className="border-b border-line">
                    <button
                      onClick={() => setOpenKriteria(open ? null : i)}
                      aria-expanded={open}
                      className="w-full flex items-center gap-4 py-4 text-left group cursor-pointer"
                    >
                      <span className="font-display text-[13px] font-bold text-ink-500 w-7 flex-shrink-0">
                        {String(i + 1).padStart(2, "0")}.
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="font-display font-semibold text-[15px] text-ink-900 group-hover:text-brand-700 transition-colors block truncate">
                          {c.name}
                        </span>
                        <span className="text-[11px] text-ink-500">
                          {c.code} · Bobot {c.weight.toFixed(2)}
                        </span>
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                          c.attribute === "COST"
                            ? "bg-surface-muted text-ink-700"
                            : "bg-brand-100 text-brand-700"
                        }`}
                      >
                        {c.attribute}
                      </span>
                      <motion.span
                        animate={{ rotate: open ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-ink-500 flex-shrink-0"
                      >
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          key="isi"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <p className="pb-4 pl-11 pr-8 text-[13px] text-ink-500 leading-relaxed">
                            {c.attribute === "COST"
                              ? `Kriteria cost: semakin kecil nilai ${c.name.toLowerCase()}, semakin tinggi skor setelah normalisasi (r = min / x).`
                              : `Kriteria benefit: semakin besar nilai ${c.name.toLowerCase()}, semakin tinggi skor setelah normalisasi (r = x / max).`}{" "}
                            Skor tiap kos dikali bobot {c.weight.toFixed(2)} lalu dijumlahkan menjadi skor akhir.
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
              {criteria.length === 0 && (
                <p className="py-6 text-[13px] text-ink-500">
                  Kriteria belum diatur. Pulihkan rubrik bawaan dari modul SPK.
                </p>
              )}
            </div>

            <Link
              href="/saw"
              className="mt-6 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-brand-600 text-white text-[13px] font-semibold hover:bg-brand-700 transition-colors"
            >
              Lihat perhitungan lengkap
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Katalog: chip area + grid kos */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Kicker tag="Katalog" />
            <h2 className="font-display font-extrabold uppercase text-[26px] sm:text-[32px] leading-[1.02] tracking-[-0.02em] text-ink-900 mt-3">
              Pilihan kos untukmu
            </h2>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-700 hover:underline underline-offset-2"
          >
            Jelajahi semua kos
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex gap-2 flex-wrap mt-6" role="group" aria-label="Filter area">
          <ChipAktif label="Semua" aktif={chipAktif === ""} onClick={() => setChipAktif("")} reduce={reduce} />
          {CHIP_LOKASI.map((lok) => (
            <ChipAktif
              key={lok}
              label={lok}
              aktif={chipAktif === lok}
              onClick={() => setChipAktif(lok)}
              reduce={reduce}
            />
          ))}
        </div>

        <motion.div
          {...motionProps}
          animate={reduce ? undefined : "show"}
          variants={gridVariants}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mt-6"
        >
          {kosChip.map((k) => (
            <motion.div key={k.id} variants={gridItem} layout>
              <KosCard
                kos={{
                  id: k.id,
                  name: k.name,
                  slug: k.slug,
                  price: k.price,
                  roomSize: k.roomSize,
                  address: k.address,
                  genderType: k.genderType,
                  campus: k.campus,
                  image: k.image,
                }}
                dynamicScore={k.score}
                distanceMeters={k.distanceMeters}
              />
            </motion.div>
          ))}
          {kosChip.length === 0 && (
            <p className="col-span-full text-center text-[13px] text-ink-500 py-12 bg-surface-tint border border-line rounded-xl">
              Tidak ada kos di area ini. Coba pilih area lain.
            </p>
          )}
        </motion.div>
      </section>

      {/* penanda jumlah katalog untuk pembaca layar */}
      <p className="sr-only">{totalKos} kos terdaftar</p>
    </div>
  );
}

function Kicker({ tag }: { tag: string }) {
  return (
    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-600">{tag}</p>
  );
}

function ChipAktif({
  label,
  aktif,
  onClick,
  reduce,
}: {
  label: string;
  aktif: boolean;
  onClick: () => void;
  reduce: boolean | null;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={aktif}
      className={`relative text-[12px] font-semibold px-4 py-1.5 rounded-full border transition-colors cursor-pointer ${
        aktif
          ? "border-brand-600 text-white"
          : "border-line bg-white text-ink-700 hover:border-brand-600 hover:text-brand-700"
      }`}
    >
      {aktif && !reduce && (
        <motion.span
          layoutId="chip-aktif-landing"
          className="absolute inset-0 rounded-full bg-brand-600"
          transition={{ duration: 0.25, ease: "easeOut" }}
        />
      )}
      {aktif && reduce && <span className="absolute inset-0 rounded-full bg-brand-600" />}
      <span className="relative z-10">{label}</span>
    </button>
  );
}
