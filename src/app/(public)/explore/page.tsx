import { prisma } from "@/lib/prisma";
import { ExploreClient, type AreaOption, type ExploreItem } from "@/components/explore/ExploreClient";

interface SearchParams {
  kampus?: string;
  lokasi?: string;
  gender?: string;
  minHarga?: string;
  maxHarga?: string;
  fasilitas?: string;
  page?: string;
}

// Kelurahan prioritas sesuai spesifikasi katalog (sekitar kampus UBSI Margonda)
const KELURAHAN_PRIORITAS = ["Margonda", "Kukusan", "Beji", "Pondok Cina", "Tanah Baru", "Kemiri Muka"];

const itemSelect = {
  id: true,
  name: true,
  slug: true,
  price: true,
  roomSize: true,
  address: true,
  genderType: true,
  campus: true,
  rating: true,
  finalScore: true,
  ranking: true,
  images: { take: 1, select: { url: true } },
} as const;

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const where: Record<string, unknown> = {};

  if (params.kampus) where.campus = params.kampus;
  if (params.lokasi) {
    // Dukung beberapa area sekaligus: "Margonda,Beji" -> address/name mengandung salah satunya
    const terms = params.lokasi.split(",").map((t) => t.trim()).filter(Boolean);
    if (terms.length > 0) {
      where.OR = terms.flatMap((term) => [
        { address: { contains: term, mode: "insensitive" } },
        { name: { contains: term, mode: "insensitive" } },
      ]);
    }
  }
  if (params.gender) where.genderType = params.gender;
  if (params.minHarga || params.maxHarga) {
    where.price = {
      ...(params.minHarga ? { gte: parseInt(params.minHarga) } : {}),
      ...(params.maxHarga ? { lte: parseInt(params.maxHarga) } : {}),
    };
  }
  const fasilitasIds = params.fasilitas ? params.fasilitas.split(",").filter(Boolean) : [];
  if (fasilitasIds.length > 0) {
    where.facilities = {
      some: { facilityId: { in: fasilitasIds } },
    };
  }

  const page = params.page ? parseInt(params.page) : 1;
  const itemsPerPage = 9;
  const skip = (page - 1) * itemsPerPage;

  const [kosList, totalCount, allFacilities, campusRows, addressRows, criteriaRows] = await Promise.all([
    prisma.kos.findMany({
      where,
      orderBy: [
        { ranking: { sort: "asc", nulls: "last" } },
        { createdAt: "desc" },
      ],
      skip,
      take: itemsPerPage,
      select: itemSelect,
    }),
    prisma.kos.count({ where }),
    prisma.facility.findMany({ orderBy: { name: "asc" } }),
    prisma.kos.findMany({ distinct: ["campus"], select: { campus: true }, orderBy: { campus: "asc" } }),
    prisma.kos.findMany({ select: { address: true } }),
    prisma.criteria.findMany({ orderBy: { code: "asc" } }),
  ]);

  // Seluruh hasil filter (untuk mode preferensi: skor & urutan dihitung ulang di klien)
  const allRows = await prisma.kos.findMany({
    where,
    orderBy: [
      { ranking: { sort: "asc", nulls: "last" } },
      { createdAt: "desc" },
    ],
    select: {
      ...itemSelect,
      ratingKecocokan: { select: { criteriaCode: true, nilai: true } },
    },
  });

  const toExploreItem = (k: {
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
    images: { url: string }[];
  }): ExploreItem => ({
    id: k.id,
    name: k.name,
    slug: k.slug,
    price: k.price,
    roomSize: k.roomSize,
    address: k.address,
    genderType: k.genderType,
    campus: k.campus,
    rating: k.rating,
    finalScore: k.finalScore,
    ranking: k.ranking,
    image: k.images[0]?.url ?? null,
  });

  const items: ExploreItem[] = kosList.map(toExploreItem);
  const allItems: ExploreItem[] = allRows.map(toExploreItem);

  const scoreMatrix: Record<string, Record<string, number>> = {};
  for (const k of allRows) {
    scoreMatrix[k.id] = Object.fromEntries(k.ratingKecocokan.map((r) => [r.criteriaCode, r.nilai]));
  }

  // Area dari data nyata: segmen pertama alamat, dihitung jumlah kosnya
  const countByArea = new Map<string, number>();
  for (const row of addressRows) {
    const area = row.address.split(",")[0].trim();
    if (!area) continue;
    countByArea.set(area, (countByArea.get(area) ?? 0) + 1);
  }
  const areas: AreaOption[] = [...countByArea.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => {
      const ai = KELURAHAN_PRIORITAS.indexOf(a.name);
      const bi = KELURAHAN_PRIORITAS.indexOf(b.name);
      if (ai !== -1 || bi !== -1) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      return b.count - a.count;
    })
    .slice(0, 12);

  const criteria = criteriaRows.map((c) => ({
    code: c.code,
    name: c.name,
    weight: c.weight,
    attribute: c.attribute as "COST" | "BENEFIT",
  }));

  const campuses = campusRows.map((row) => row.campus);
  const totalPages = Math.ceil(totalCount / itemsPerPage);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 text-left text-ink-900">
      {/* Header editorial */}
      <div className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-600">Katalog</p>
        <h1 className="font-display font-extrabold uppercase text-[30px] md:text-[38px] leading-[1.0] tracking-[-0.02em] text-ink-900 mt-2">
          Cari kos di sekitar UBSI Margonda
        </h1>
        <p className="text-[13px] text-ink-500 mt-2">
          Urutan bawaan mengikuti ranking SAW dari data live. Gunakan bobot preferensi untuk mengurutkan ulang
          sesuai keinginanmu.
        </p>
      </div>

      <ExploreClient
        items={items}
        allItems={allItems}
        totalCount={totalCount}
        page={page}
        totalPages={totalPages}
        params={{
          kampus: params.kampus,
          lokasi: params.lokasi,
          gender: params.gender,
          minHarga: params.minHarga,
          maxHarga: params.maxHarga,
          fasilitas: params.fasilitas,
        }}
        facilities={allFacilities.map((f) => ({ id: f.id, name: f.name, type: f.type }))}
        campuses={campuses}
        areas={areas}
        criteria={criteria}
        scoreMatrix={scoreMatrix}
      />
    </div>
  );
}
