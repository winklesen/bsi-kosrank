import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { prisma } from "@/lib/prisma";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const totalKos = await prisma.kos.count({ where: { isActive: true } });

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar totalKos={totalKos} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
