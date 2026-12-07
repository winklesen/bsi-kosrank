import Link from "next/link";
import { MapPin, Star } from "lucide-react";

interface KosCardProps {
  kos: {
    id: string;
    name: string;
    slug: string;
    price: number;
    roomSize: string;
    address: string;
    genderType: string;
    campus: string;
    rating?: number | null;
    finalScore?: number | null;
    ranking?: number | null;
    image?: string | null;
    images?: { url: string }[];
  };
  distanceMeters?: number;
  dynamicScore?: number;
  dynamicRank?: number;
}

const GENDER_LABEL: Record<string, string> = {
  PUTRA: "Putra",
  PUTRI: "Putri",
  CAMPUR: "Campur",
};

export function KosCard({ kos, distanceMeters, dynamicScore, dynamicRank }: KosCardProps) {
  const imageUrl = kos.image || (kos.images && kos.images[0]?.url);
  const area = kos.address.split(",")[0].trim();
  const rank = dynamicRank ?? kos.ranking;
  const score = dynamicScore ?? kos.finalScore;
  const distanceLabel =
    distanceMeters === undefined
      ? null
      : distanceMeters >= 1000
        ? `${(distanceMeters / 1000).toFixed(1)} km`
        : `${Math.round(distanceMeters)} m`;

  return (
    <Link
      href={`/kos/${kos.slug}`}
      className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      <article className="group h-full flex flex-col bg-white border border-line rounded-xl overflow-hidden text-left transition-all duration-200 hover:border-brand-600/70 hover:shadow-[0_12px_32px_rgba(37,52,69,0.10)] hover:-translate-y-0.5">
        {/* Foto */}
        <div className="relative aspect-[4/3] bg-surface-tint overflow-hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={`Foto ${kos.name}`}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-ink-500/50">
              <MapPin className="w-8 h-8" aria-hidden="true" />
              <span className="text-[11px]">Belum ada foto</span>
            </div>
          )}

          {rank != null && (
            <span
              className={`absolute top-2.5 left-2.5 text-[10px] font-bold tracking-[0.06em] px-2 py-1 rounded-md text-white ${
                rank === 1 ? "bg-brand-600" : "bg-brand-900"
              }`}
            >
              RANK #{rank}
            </span>
          )}

          <span className="absolute top-2.5 right-2.5 bg-white/95 border border-line text-ink-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
            {GENDER_LABEL[kos.genderType] ?? kos.genderType}
          </span>
        </div>

        {/* Konten */}
        <div className="flex flex-col flex-1 p-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-500">{area}</p>
          <h3 className="font-display font-semibold text-[14px] leading-snug text-ink-900 truncate mt-0.5 group-hover:text-brand-700 transition-colors">
            {kos.name}
          </h3>

          <div className="flex items-center gap-2.5 text-[11px] text-ink-500 mt-1.5">
            {kos.rating != null && (
              <span className="flex items-center gap-1">
                <Star className="w-3 h-3 fill-star text-star" aria-hidden="true" />
                <span className="font-semibold text-ink-900">{kos.rating.toFixed(1)}</span>
              </span>
            )}
            {distanceLabel && <span>{distanceLabel} dari UBSI</span>}
          </div>

          <div className="flex items-end justify-between gap-2 mt-auto pt-3 border-t border-line">
            <div className="min-w-0">
              {score != null && (
                <span className="inline-flex items-center bg-brand-50 text-brand-700 text-[11px] font-bold px-2 py-0.5 rounded-full">
                  Cocok {Math.round(score * 100)}%
                </span>
              )}
            </div>
            <p className="text-right flex-shrink-0">
              <span className="font-display font-bold text-[15px] text-ink-900">
                Rp{kos.price.toLocaleString("id-ID")}
              </span>
              <span className="block text-[10px] text-ink-500">/bulan</span>
            </p>
          </div>
        </div>
      </article>
    </Link>
  );
}
