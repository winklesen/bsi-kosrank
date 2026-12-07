import { prisma } from "@/lib/prisma";
import { calculateDynamicSAW } from "@/features/saw/engine";
import LandingPageInteractive, {
  type LandingKosItem,
  type LandingCriteria,
} from "@/components/layout/LandingPageInteractive";

export default async function HomePage() {
  const [recommendations, totalKos, criteriaRows] = await Promise.all([
    calculateDynamicSAW(),
    prisma.kos.count(),
    prisma.criteria.findMany({ orderBy: { code: "asc" } }),
  ]);

  // Format recommendations to the expected structure
  const formattedKos: LandingKosItem[] = recommendations.map((item) => ({
    id: item.kos.id,
    name: item.kos.name,
    slug: item.kos.slug,
    price: item.kos.price,
    roomSize: item.kos.roomSize,
    address: item.kos.address,
    campus: item.kos.campus,
    genderType: item.kos.genderType,
    latitude: item.kos.latitude,
    longitude: item.kos.longitude,
    score: item.score,
    distanceMeters: item.distanceMeters,
    image: item.kos.images[0]?.url || null,
  }));

  const criteria: LandingCriteria[] = criteriaRows.map((c) => ({
    code: c.code,
    name: c.name,
    weight: c.weight,
    attribute: c.attribute,
  }));

  return (
    <LandingPageInteractive initialKos={formattedKos} totalKos={totalKos} criteria={criteria} />
  );
}
