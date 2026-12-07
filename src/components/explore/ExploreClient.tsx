"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { ChevronDown, MapPin, RotateCcw, SlidersHorizontal } from "lucide-react";
import { KosCard } from "@/components/cards/KosCard";
import { rankFromScoreMatrix } from "@/features/saw/scorers";

export interface ExploreItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  roomSize: string;
  address: string;
  genderType: string;
  campus: string;
  rating: number | null;
  finalScore: number | null;
  ranking: number | null;
  image: string | null;
}

export interface ExploreCriteria {
  code: string;
  name: string;
  weight: number;
  attribute: "COST" | "BENEFIT";
}

export interface AreaOption {
  name: string;
  count: number;
}

interface FacilityOption {
  id: string;
  name: string;
  type: string;
}

export interface ExploreQueryParams {
  kampus?: string;
  lokasi?: string;
  gender?: string;
  minHarga?: string;
  maxHarga?: string;
  fasilitas?: string;
}

interface ExploreClientProps {
  items: ExploreItem[];
  allItems: ExploreItem[];
  totalCount: number;
  page: number;
  totalPages: number;
  params: ExploreQueryParams;
  facilities: FacilityOption[];
  campuses: string[];
  areas: AreaOption[];
  criteria: ExploreCriteria[];
  scoreMatrix: Record<string, Record<string, number>>;
}

const GENDER_OPTIONS = [
  { value: "PUTRA", label: "Putra" },
  { value: "PUTRI", label: "Putri" },
  { value: "CAMPUR", label: "Campur" },
];

const gridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

const gridItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: "easeOut" } },
};

export function ExploreClient({
  items,
  allItems,
  totalCount,
  page,
  totalPages,
  params,
  facilities,
  campuses,
  areas,
  criteria,
  scoreMatrix,
}: ExploreClientProps) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [isPending, startTransition] = useTransition();

  const [lokasi, setLokasi] = useState(params.lokasi || "");
  const [areaDipilih, setAreaDipilih] = useState<string[]>(
    params.lokasi ? params.lokasi.split(",").filter(Boolean) : []
  );
  const [kampus, setKampus] = useState(params.kampus || "");
  const [gender, setGender] = useState(params.gender || "");
  const [minHarga, setMinHarga] = useState(params.minHarga || "");
  const [maxHarga, setMaxHarga] = useState(params.maxHarga || "");
  const [fasilitas, setFasilitas] = useState<string[]>(
    params.fasilitas ? params.fasilitas.split(",").filter(Boolean) : []
  );

  // Reset state lokal saat URL berubah (adjust during render, tanpa effect)
  const [lastParams, setLastParams] = useState(params);
  if (lastParams !== params) {
    setLastParams(params);
    setLokasi(params.lokasi || "");
    setAreaDipilih(params.lokasi ? params.lokasi.split(",").filter(Boolean) : []);
    setKampus(params.kampus || "");
    setGender(params.gender || "");
    setMinHarga(params.minHarga || "");
    setMaxHarga(params.maxHarga || "");
    setFasilitas(params.fasilitas ? params.fasilitas.split(",").filter(Boolean) : []);
  }

  // Mode preferensi: bobot diatur pengguna, skor & urutan dihitung ulang di klien
  const [preferensi, setPreferensi] = useState(false);
  const [bobot, setBobot] = useState<Record<string, number>>(() =>
    Object.fromEntries(criteria.map((c) => [c.code, Math.round(c.weight * 100)]))
  );

  const hasilPreferensi = useMemo(() => {
    if (!preferensi || criteria.length === 0) return null;
    const weights: Record<string, number> = {};
    let total = 0;
    for (const c of criteria) {
      const w = bobot[c.code] ?? 0;
      weights[c.code] = w;
      total += w;
    }
    if (total <= 0) return null;
    for (const code of Object.keys(weights)) weights[code] = weights[code] / total;

    const ids = allItems.map((k) => k.id);
    // Kos tanpa baris RatingKecocokan tetap ikut dihitung (semua skornya 0)
    const safeMatrix: Record<string, Record<string, number>> = {};
    for (const k of allItems) safeMatrix[k.id] = scoreMatrix[k.id] ?? {};
    const attributes: Record<string, "COST" | "BENEFIT"> = Object.fromEntries(
      criteria.map((c) => [c.code, c.attribute])
    );
    const codes = criteria.map((c) => c.code);
    const ranked = rankFromScoreMatrix(ids, safeMatrix, weights, attributes, codes);
    const byId = new Map(ranked.map((r, idx) => [r.id, { score: r.score, rank: idx + 1 }]));
    return [...allItems]
      .map((k) => ({ kos: k, hasil: byId.get(k.id) }))
      .filter((x): x is { kos: ExploreItem; hasil: { score: number; rank: number } } => Boolean(x.hasil))
      .sort((a, b) => a.hasil.rank - b.hasil.rank);
  }, [preferensi, criteria, bobot, allItems, scoreMatrix]);

  const toggleArea = (name: string) => {
    setAreaDipilih((prev) => {
      const gabung = prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name];
      setLokasi(gabung.join(","));
      return gabung;
    });
  };

  const toggleFasilitas = (id: string) => {
    setFasilitas((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  };

  const buildParams = () => {
    const p = new URLSearchParams();
    if (kampus) p.set("kampus", kampus);
    if (lokasi) p.set("lokasi", lokasi);
    if (gender) p.set("gender", gender);
    if (minHarga) p.set("minHarga", minHarga);
    if (maxHarga) p.set("maxHarga", maxHarga);
    if (fasilitas.length > 0) p.set("fasilitas", fasilitas.join(","));
    return p;
  };

  const applyFilter = () => {
    const p = buildParams();
    startTransition(() => {
      router.push(p.toString() ? `/explore?${p.toString()}` : "/explore");
    });
  };

  const resetFilter = () => {
    setLokasi("");
    setAreaDipilih([]);
    setKampus("");
    setGender("");
    setMinHarga("");
    setMaxHarga("");
    setFasilitas([]);
    setPreferensi(false);
    startTransition(() => {
      router.push("/explore");
    });
  };

  const pageHref = (pageNum: number) => {
    const p = buildParams();
    p.set("page", pageNum.toString());
    return `/explore?${p.toString()}`;
  };

  const inputClass =
    "w-full text-[13px] h-9 px-3 rounded-lg border border-line bg-white outline-none focus:border-brand-600 text-ink-900 transition-colors";

  const tampil: { kos: ExploreItem; score?: number; rank?: number }[] = preferensi
    ? (hasilPreferensi ?? []).map((x) => ({ kos: x.kos, score: x.hasil.score, rank: x.hasil.rank }))
    : items.map((kos) => ({ kos }));

  const first = (page - 1) * 9 + 1;
  const last = Math.min(page * 9, totalCount);

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start">
      {/* Sidebar filter akordeon */}
      <aside className="w-full lg:w-[280px] flex-shrink-0 lg:sticky lg:top-28">
        <div className="bg-white border border-line rounded-xl p-5 text-left">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <SlidersHorizontal className="w-4 h-4 text-brand-600" aria-hidden="true" />
            <span className="font-display font-bold text-[13px] uppercase tracking-[0.08em] text-ink-900">
              Filter
            </span>
          </div>

          <FilterGroup title="Pencarian" defaultOpen>
            <input
              type="text"
              value={lokasi}
              onChange={(e) => {
                setLokasi(e.target.value);
                setAreaDipilih(e.target.value ? e.target.value.split(",") : []);
              }}
              placeholder="Nama kos, jalan, atau area..."
              aria-label="Cari nama kos, jalan, atau area"
              className={inputClass}
            />
          </FilterGroup>

          <FilterGroup title="Area / Kelurahan" defaultOpen>
            <div className="flex flex-wrap gap-1.5">
              <ChipKecil label="Semua" aktif={areaDipilih.length === 0 && !lokasi} onClick={() => { setAreaDipilih([]); setLokasi(""); }} />
              {areas.map((a) => (
                <ChipKecil
                  key={a.name}
                  label={`${a.name} (${a.count})`}
                  aktif={areaDipilih.includes(a.name)}
                  onClick={() => toggleArea(a.name)}
                />
              ))}
            </div>
            <p className="text-[11px] text-ink-500 mt-2.5">Bisa pilih lebih dari satu area.</p>
          </FilterGroup>

          <FilterGroup title="Rentang Harga" defaultOpen>
            <div className="flex gap-2 items-center">
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-ink-500">Rp</span>
                <input
                  type="number"
                  placeholder="Min"
                  aria-label="Harga minimum"
                  value={minHarga}
                  onChange={(e) => setMinHarga(e.target.value)}
                  className={`${inputClass} pl-7`}
                />
              </div>
              <span className="text-ink-500 text-xs">–</span>
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-ink-500">Rp</span>
                <input
                  type="number"
                  placeholder="Max"
                  aria-label="Harga maksimum"
                  value={maxHarga}
                  onChange={(e) => setMaxHarga(e.target.value)}
                  className={`${inputClass} pl-7`}
                />
              </div>
            </div>
          </FilterGroup>

          {facilities.length > 0 && (
            <FilterGroup title="Fasilitas">
              <div className="grid grid-cols-1 gap-y-1.5 max-h-48 overflow-y-auto pr-1">
                {facilities.map((f) => (
                  <label
                    key={f.id}
                    className="flex items-center gap-2 text-[12.5px] text-ink-700 cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={fasilitas.includes(f.id)}
                      onChange={() => toggleFasilitas(f.id)}
                      className="rounded accent-brand-600 cursor-pointer"
                    />
                    <span className="truncate">{f.name}</span>
                  </label>
                ))}
              </div>
            </FilterGroup>
          )}

          <FilterGroup title="Tipe & Kampus">
            <div className="flex gap-1.5 flex-wrap mb-3">
              <ChipKecil label="Semua" aktif={!gender} onClick={() => setGender("")} />
              {GENDER_OPTIONS.map((g) => (
                <ChipKecil key={g.value} label={g.label} aktif={gender === g.value} onClick={() => setGender(g.value)} />
              ))}
            </div>
            {campuses.length > 0 && (
              <select value={kampus} onChange={(e) => setKampus(e.target.value)} aria-label="Pilih kampus" className={inputClass}>
                <option value="">Semua Kampus</option>
                {campuses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </FilterGroup>

          {criteria.length > 0 && (
            <FilterGroup title="Bobot Preferensi">
              {!preferensi ? (
                <div>
                  <p className="text-[12px] text-ink-500 leading-relaxed">
                    Atur bobot tiap kriteria SAW sesuai keinginanmu, lalu skor dan urutan kos dihitung ulang
                    langsung di halaman ini.
                  </p>
                  <button
                    onClick={() => setPreferensi(true)}
                    className="mt-3 w-full h-9 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    Aktifkan Preferensi
                  </button>
                </div>
              ) : (
                <div>
                  <div className="space-y-3">
                    {criteria.map((c) => (
                      <div key={c.code}>
                        <div className="flex items-center justify-between text-[11.5px] mb-1">
                          <span className="font-semibold text-ink-900">
                            {c.code} · {c.name}
                          </span>
                          <span className="font-mono text-ink-500">
                            {((bobot[c.code] ?? 0) / 100).toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={bobot[c.code] ?? 0}
                          onChange={(e) => setBobot((prev) => ({ ...prev, [c.code]: Number(e.target.value) }))}
                          aria-label={`Bobot ${c.name}`}
                          className="w-full accent-brand-600 cursor-pointer"
                        />
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-ink-500 mt-2.5">
                    Total bobot dinormalisasi otomatis menjadi 1.00.
                  </p>
                  <button
                    onClick={() => setPreferensi(false)}
                    className="mt-3 w-full h-9 rounded-lg border border-line text-ink-700 text-[12.5px] font-semibold hover:border-brand-600 hover:text-brand-700 transition-colors cursor-pointer"
                  >
                    Nonaktifkan
                  </button>
                </div>
              )}
            </FilterGroup>
          )}

          <div className="flex flex-col gap-2 pt-4">
            <button
              onClick={resetFilter}
              disabled={isPending}
              className="bg-white border border-brand-600 text-brand-700 hover:bg-brand-50 rounded-lg text-[13px] font-semibold h-9 w-full cursor-pointer flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Filter
            </button>
            <button
              onClick={applyFilter}
              disabled={isPending}
              className="bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-[13px] font-semibold h-9 w-full cursor-pointer flex items-center justify-center transition-colors disabled:opacity-50"
            >
              {isPending ? "Memuat..." : "Terapkan Filter"}
            </button>
          </div>
        </div>

        {/* Highlight di bawah filter */}
        <div className="mt-4 bg-brand-900 text-white rounded-xl p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-brand-500">Transparansi</p>
          <h3 className="font-display font-bold text-[15px] mt-2 leading-snug">
            Bagaimana skor SAW dihitung?
          </h3>
          <p className="text-[12px] text-white/65 leading-relaxed mt-1.5">
            Matriks keputusan, normalisasi, hingga ranking akhir dibuka untuk publik.
          </p>
          <Link
            href="/saw"
            className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-500 hover:text-white transition-colors"
          >
            Lihat perhitungan →
          </Link>
        </div>
      </aside>

      {/* Grid hasil */}
      <div className="flex-grow w-full min-w-0">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          {preferensi ? (
            <p className="text-[12.5px] text-ink-500">
              <span className="font-semibold text-ink-900">{tampil.length} kos</span> diurutkan ulang sesuai
              bobot preferensimu
            </p>
          ) : totalCount > 0 ? (
            <p className="text-[12.5px] text-ink-500">
              Menampilkan <span className="font-semibold text-ink-900">{first}–{last}</span> dari{" "}
              <span className="font-semibold text-ink-900">{totalCount}</span> kos
            </p>
          ) : (
            <p className="text-[12.5px] text-ink-500">
              Tidak ada kos yang cocok dengan filter saat ini.
            </p>
          )}
          {preferensi && (
            <span className="text-[10px] font-bold uppercase tracking-[0.1em] bg-brand-100 text-brand-700 px-2.5 py-1 rounded-full">
              Mode Preferensi Aktif
            </span>
          )}
        </div>

        {tampil.length > 0 ? (
          <motion.div
            key={preferensi ? "preferensi" : `page-${page}`}
            initial={reduce ? false : "hidden"}
            animate={reduce ? undefined : "show"}
            variants={gridVariants}
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-4"
          >
            {tampil.map(({ kos, score, rank }) => (
              <motion.div key={kos.id} variants={gridItem} layout>
                <KosCard kos={kos} dynamicScore={score} dynamicRank={rank} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-surface-tint rounded-xl border border-line text-ink-500 mt-4">
            <MapPin className="w-12 h-12 mb-3 opacity-30" aria-hidden="true" />
            <p className="font-display font-semibold text-[14px] text-ink-900">Tidak ada kos ditemukan</p>
            <p className="text-xs mt-0.5">Coba ubah filter area, tipe kos, atau harga.</p>
          </div>
        )}

        {/* Pagination (mode ranking SAW) */}
        {!preferensi && totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8 pt-6 border-t border-line">
            {page > 1 ? (
              <Link
                href={pageHref(page - 1)}
                className="h-8 px-3 border border-line bg-white rounded-lg hover:border-brand-600 hover:text-brand-600 text-ink-900 text-[13px] font-semibold flex items-center justify-center cursor-pointer transition-colors"
              >
                ← Prev
              </Link>
            ) : (
              <span className="h-8 px-3 border border-line bg-white opacity-50 rounded-lg text-ink-500 text-[13px] font-semibold flex items-center justify-center">
                ← Prev
              </span>
            )}

            <PaginationNumbers page={page} totalPages={totalPages} pageHref={pageHref} />

            {page < totalPages ? (
              <Link
                href={pageHref(page + 1)}
                className="h-8 px-3 border border-line bg-white rounded-lg hover:border-brand-600 hover:text-brand-600 text-ink-900 text-[13px] font-semibold flex items-center justify-center cursor-pointer transition-colors"
              >
                Next →
              </Link>
            ) : (
              <span className="h-8 px-3 border border-line bg-white opacity-50 rounded-lg text-ink-500 text-[13px] font-semibold flex items-center justify-center">
                Next →
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ChipKecil({ label, aktif, onClick }: { label: string; aktif: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={aktif}
      className={`text-[11.5px] font-semibold px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
        aktif
          ? "border-brand-600 bg-brand-600 text-white"
          : "border-line bg-white text-ink-700 hover:border-brand-600 hover:text-brand-700"
      }`}
    >
      {label}
    </button>
  );
}

function FilterGroup({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center justify-between py-3.5 text-left cursor-pointer group"
      >
        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-900 group-hover:text-brand-700 transition-colors">
          {title}
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-ink-500">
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
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="pb-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PaginationNumbers({
  page,
  totalPages,
  pageHref,
}: {
  page: number;
  totalPages: number;
  pageHref: (n: number) => string;
}) {
  const pages: (number | string)[] = [];
  const maxVisible = 5;
  if (totalPages <= maxVisible) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else if (page <= 3) {
    pages.push(1, 2, 3, 4, "...", totalPages);
  } else if (page >= totalPages - 2) {
    pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
  } else {
    pages.push(1, "...", page - 1, page, page + 1, "...", totalPages);
  }

  return (
    <div className="flex items-center gap-1.5">
      {pages.map((p, idx) =>
        typeof p === "number" ? (
          <Link
            key={idx}
            href={pageHref(p)}
            aria-current={p === page ? "page" : undefined}
            className={`h-8 w-8 rounded-lg text-[13px] flex items-center justify-center cursor-pointer transition-colors ${
              p === page
                ? "bg-brand-600 text-white font-semibold"
                : "border border-line bg-white hover:border-brand-600 hover:text-brand-600 text-ink-900"
            }`}
          >
            {p}
          </Link>
        ) : (
          <span key={idx} className="px-1 text-ink-500 text-sm font-semibold select-none">
            {p}
          </span>
        )
      )}
    </div>
  );
}
