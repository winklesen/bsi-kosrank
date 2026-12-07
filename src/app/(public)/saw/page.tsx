import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, Award } from "lucide-react";
import { getSAWCalculationDetails, roundHalfUp2 } from "@/features/saw/engine";
import { Reveal } from "@/components/Reveal";

// Data live: recompute tiap request (kriteria bisa berubah dari panel admin)
export const dynamic = "force-dynamic";

// Urutan alternatif studi kasus sesuai data_kost.xlsx (A01..A05)
const ALTERNATIVES = [
  "Kost Noeks Cinere Depok",
  "Kost Pondok Rindang Tipe C Beji Depok",
  "Kost Singgahsini Taman Bunga Tipe C Cimanggis Depok",
  "Kost Singgahsini DFlory Tipe B Cinere Depok",
  "Kost Rumah Nimas Sawangan Depok",
];

function SectionHeader({ num, title, icon: Icon }: { num: string; title: string; icon?: typeof Award }) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <span className="font-display font-extrabold text-[15px] text-brand-600">{num}</span>
      <h2 className="font-display font-bold text-[17px] text-ink-900 flex items-center gap-2">
        {title}
        {Icon && <Icon className="w-4.5 h-4.5 text-brand-600" aria-hidden="true" />}
      </h2>
    </div>
  );
}

export default async function SawPublicPage() {
  const caseKos = await prisma.kos.findMany({
    where: { name: { in: ALTERNATIVES }, isActive: true },
  });
  const orderedKos = ALTERNATIVES.map(
    (name) => caseKos.find((k) => k.name === name)
  ).filter((k): k is NonNullable<typeof k> => Boolean(k));
  const ids = orderedKos.map((k) => k.id);

  // useSeededScores=true: 5 alternatif pakai skor eksak data_kost.xlsx (matematika persis Excel)
  const details = await getSAWCalculationDetails(ids, true);
  const subCriteria = await prisma.subCriteria.findMany({
    orderBy: { score: "desc" },
    include: { criteria: true },
  });

  // Kriteria bisa saja dibersihkan dari modul SPK
  if (details.criteriaList.length === 0) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-left text-ink-900">
        <div className="flex flex-col items-center justify-center py-12 bg-surface-tint rounded-xl border border-line text-center">
          <p className="font-display font-semibold text-[15px] text-ink-900">Kriteria belum diatur</p>
          <p className="text-[13px] text-ink-500 mt-1">
            Perhitungan SAW butuh kriteria. Pulihkan rubrik bawaan dari modul SPK di{" "}
            <Link href="/kos" className="text-brand-700 font-semibold hover:underline">/kos</Link>.
          </p>
        </div>
      </div>
    );
  }

  const codeByKosId = new Map(orderedKos.map((k, i) => [k.id, `A0${i + 1}`]));

  // Empty state: 5 alternatif studi kasus belum ada di database
  if (orderedKos.length === 0) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-left text-ink-900">
        <div className="flex flex-col items-center justify-center py-12 bg-surface-tint rounded-xl border border-line text-center">
          <p className="font-display font-semibold text-[15px] text-ink-900">Data studi kasus belum tersedia</p>
          <p className="text-[13px] text-ink-500 mt-1 max-w-md leading-relaxed">
            Lima alternatif perhitungan SAW (A01-A05) belum ada di database. Jalankan{" "}
            <span className="font-mono text-[12px]">npx tsx prisma/seed.ts</span> untuk mengisi data, atau buka{" "}
            <Link href="/explore" className="text-brand-700 font-semibold hover:underline">Eksplor</Link> untuk melihat ranking global.
          </p>
        </div>
      </div>
    );
  }

  const scoreById = new Map(details.ranked.map((r) => [r.kos.id, r]));

  const thClass = "px-3 py-2 text-left text-[10px] font-bold uppercase tracking-[0.08em] text-ink-500";
  const tdClass = "px-3 py-2 text-[13px] text-ink-900 border-t border-line";
  const cardClass = "bg-white border border-line rounded-xl overflow-hidden overflow-x-auto";

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 text-left text-ink-900">
      {/* Header editorial */}
      <div className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-600">Transparansi</p>
        <h1 className="font-display font-extrabold uppercase text-[30px] md:text-[38px] leading-[1.0] tracking-[-0.02em] text-ink-900 mt-2">
          Perhitungan SAW
        </h1>
        <p className="text-[13.5px] text-ink-500 mt-2 max-w-3xl leading-relaxed">
          Seluruh langkah metode <span className="font-semibold text-ink-900">Simple Additive Weighting</span>{" "}
          dibuka untuk publik: lima kriteria berbobot, matriks keputusan, normalisasi, hingga ranking akhir,
          dihitung langsung dari 5 alternatif studi kasus sesuai{" "}
          <span className="font-mono text-[12px]">data_kost.xlsx</span>.
        </p>

        {/* Ringkasan bobot dari data live */}
        <div className="flex flex-wrap gap-2 mt-4">
          {details.criteriaList.map((c) => (
            <span
              key={c.id}
              className="text-[11px] font-semibold bg-white border border-line rounded-full px-3 py-1 text-ink-700"
            >
              {c.code} <span className="font-mono font-bold text-brand-700">{c.weight.toFixed(2)}</span>
              <span className="text-ink-500"> · {c.attribute}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 1. Kriteria & Bobot */}
      <Reveal className="mb-9">
        <SectionHeader num="01" title="Kriteria & Bobot" />
        <div className={cardClass}>
          <table className="w-full min-w-[640px]">
            <thead className="bg-surface-muted">
              <tr>
                <th className={thClass}>Kode</th>
                <th className={thClass}>Kriteria</th>
                <th className={thClass}>Bobot</th>
                <th className={thClass}>Atribut</th>
                <th className={thClass}>Rubrik Sub-Kriteria</th>
              </tr>
            </thead>
            <tbody>
              {details.criteriaList.map((c) => {
                const rubric = subCriteria
                  .filter((s) => s.criteriaId === c.id)
                  .sort((a, b) => a.score - b.score)
                  .map((s) => `${s.name} = ${s.score}`)
                  .join(" · ");
                return (
                  <tr key={c.id}>
                    <td className={`${tdClass} font-semibold`}>{c.code}</td>
                    <td className={tdClass}>{c.name}</td>
                    <td className={`${tdClass} font-mono`}>{c.weight.toFixed(2)}</td>
                    <td className={tdClass}>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          c.attribute === "COST"
                            ? "bg-surface-muted text-ink-700"
                            : "bg-brand-100 text-brand-700"
                        }`}
                      >
                        {c.attribute}
                      </span>
                    </td>
                    <td className={`${tdClass} text-[12px] text-ink-500`}>{rubric}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Reveal>

      {/* 2. Alternatif */}
      <Reveal className="mb-9">
        <SectionHeader num="02" title="Alternatif Kos" />
        <div className={cardClass}>
          <table className="w-full min-w-[640px]">
            <thead className="bg-surface-muted">
              <tr>
                <th className={thClass}>Kode</th>
                <th className={thClass}>Nama Kos</th>
                <th className={thClass}>Harga</th>
                <th className={thClass}>Ukuran</th>
                <th className={thClass}>Rating</th>
              </tr>
            </thead>
            <tbody>
              {orderedKos.map((k, i) => (
                <tr key={k.id}>
                  <td className={`${tdClass} font-semibold`}>A0{i + 1}</td>
                  <td className={tdClass}>
                    <Link href={`/kos/${k.slug}`} className="text-brand-700 font-medium hover:text-brand-600 hover:underline">
                      {k.name}
                    </Link>
                  </td>
                  <td className={tdClass}>Rp {k.price.toLocaleString("id-ID")}</td>
                  <td className={tdClass}>{k.roomSize}</td>
                  <td className={tdClass}>{k.rating ?? <span className="text-ink-500 italic">Not found</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>

      {/* 3. Matriks Keputusan (X) */}
      <Reveal className="mb-9">
        <SectionHeader num="03" title="Matriks Keputusan (X)" />
        <div className={cardClass}>
          <table className="w-full min-w-[560px]">
            <thead className="bg-surface-muted">
              <tr>
                <th className={thClass}>Kode</th>
                {details.criteriaList.map((c) => (
                  <th key={c.id} className={`${thClass} text-center`}>{c.code} · {c.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orderedKos.map((k, i) => (
                <tr key={k.id}>
                  <td className={`${tdClass} font-semibold`}>A0{i + 1}</td>
                  {details.criteriaList.map((c) => (
                    <td key={c.id} className={`${tdClass} text-center font-mono`}>
                      {details.scoreMatrix[k.id]?.[c.code] ?? 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>

      {/* 4. Matriks Ternormalisasi (R) */}
      <Reveal className="mb-9">
        <SectionHeader num="04" title="Matriks Ternormalisasi (R)" />
        <p className="text-[12px] text-ink-500 mb-3">
          Benefit: r<sub>ij</sub> = x<sub>ij</sub> / max(x<sub>ij</sub>) · Cost: r<sub>ij</sub> = min(x<sub>ij</sub>) / x<sub>ij</sub>
        </p>
        <div className={cardClass}>
          <table className="w-full min-w-[560px]">
            <thead className="bg-surface-muted">
              <tr>
                <th className={thClass}>Kode</th>
                {details.criteriaList.map((c) => (
                  <th key={c.id} className={`${thClass} text-center`}>{c.code}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orderedKos.map((k, i) => (
                <tr key={k.id}>
                  <td className={`${tdClass} font-semibold`}>A0{i + 1}</td>
                  {details.criteriaList.map((c) => (
                    <td key={c.id} className={`${tdClass} text-center font-mono`}>
                      {(details.normalMatrix[k.id]?.[c.code] ?? 0).toFixed(4)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>

      {/* 5. Perkalian W*R */}
      <Reveal className="mb-9">
        <SectionHeader num="05" title="Perkalian W × R (Skor Akhir)" />
        <div className="space-y-2.5">
          {orderedKos.map((k, i) => {
            const r = scoreById.get(k.id);
            if (!r) return null;
            const pct = Math.min(100, Math.round(r.score * 100));
            return (
              <div key={k.id} className="bg-white border border-line rounded-xl p-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-[13px] font-semibold">
                    <span className="font-display font-bold text-brand-600 mr-1.5">A0{i + 1}</span>
                    {k.name}
                  </span>
                  <span className="font-display text-[18px] font-bold text-brand-700">
                    {roundHalfUp2(r.score).toFixed(2)}
                  </span>
                </div>
                <div className="h-1.5 bg-surface-muted rounded-full mt-2 overflow-hidden" aria-hidden="true">
                  <div className="h-full bg-brand-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[11px] font-mono text-ink-500 mt-2 leading-relaxed">
                  {details.criteriaList.map((c) => `(${c.weight} × ${(details.normalMatrix[k.id]?.[c.code] ?? 0).toFixed(4)})`).join(" + ")}
                </p>
              </div>
            );
          })}
        </div>
      </Reveal>

      {/* 6. Ranking */}
      <Reveal className="mb-8">
        <SectionHeader num="06" title="Ranking Akhir" icon={Award} />
        <div className={cardClass}>
          <table className="w-full min-w-[560px]">
            <thead className="bg-surface-muted">
              <tr>
                <th className={thClass}>Rangking</th>
                <th className={thClass}>Kode</th>
                <th className={thClass}>Nama Kos</th>
                <th className={thClass}>Nilai</th>
              </tr>
            </thead>
            <tbody>
              {details.ranked.map((r, idx) => {
                const code = codeByKosId.get(r.kos.id);
                return (
                  <tr key={r.kos.id} className={idx === 0 ? "bg-brand-50" : ""}>
                    <td className={`${tdClass} font-display font-bold`}>
                      {idx === 0 ? (
                        <span className="bg-brand-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-full">#{idx + 1}</span>
                      ) : (
                        `#${idx + 1}`
                      )}
                    </td>
                    <td className={`${tdClass} font-semibold`}>{code}</td>
                    <td className={tdClass}>
                      <Link href={`/kos/${r.kos.slug}`} className="text-brand-700 font-medium hover:text-brand-600 hover:underline">
                        {r.kos.name}
                      </Link>
                    </td>
                    <td className={`${tdClass} font-display font-bold`}>{roundHalfUp2(r.score).toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Reveal>

      <div className="flex items-start gap-2 text-[11px] text-ink-500 leading-relaxed bg-surface-tint border border-line rounded-xl p-3.5">
        <ArrowLeft className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Catatan: perhitungan di atas dihitung ulang langsung dari data live (kriteria di database) untuk 5 alternatif
          studi kasus. Ranking global seluruh kos tersedia di halaman <Link href="/explore" className="text-brand-700 font-semibold hover:underline">Cari Kos</Link>.
        </span>
      </div>
    </div>
  );
}
