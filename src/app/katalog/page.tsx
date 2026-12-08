import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Bike, Info, RotateCcw } from "lucide-react";
import { BikeCard } from "@/components/catalog/bike-card";
import { BikeDetailSheetProvider } from "@/components/catalog/bike-detail-sheet";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { MobilePageHeader } from "@/components/layout/mobile-page-header";
import { SiteHeader } from "@/components/layout/site-header";
import { getCatalogData } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Katalog Sepeda",
  description:
    "Jelajahi armada sepeda berdasarkan kategori dan ketersediaan unit fisik.",
};

interface CatalogPageProps {
  searchParams: Promise<{
    kategori?: string;
    q?: string;
  }>;
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const params = await searchParams;
  const activeCategory =
    typeof params.kategori === "string" ? params.kategori.trim() : "";
  const searchQuery = typeof params.q === "string" ? params.q.trim() : "";

  const { categories, bikes, isPreviewMode } = await getCatalogData({
    categorySlug: activeCategory || undefined,
    search: searchQuery || undefined,
  });

  const activeCategoryObj = categories.find(
    (cat) => cat.slug.toLowerCase() === activeCategory.toLowerCase()
  );

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <MobilePageHeader title={activeCategoryObj?.name ?? "Katalog"} />
      <SiteHeader activePath="catalog" />

      <main className="mx-auto max-w-5xl space-y-5 px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
        <h1 className="hidden font-display text-2xl font-semibold tracking-tight sm:block sm:text-3xl">
          {activeCategoryObj ? activeCategoryObj.name : "Katalog Sepeda"}
        </h1>

        {isPreviewMode ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-900"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Menampilkan data pratinjau karena variabel lingkungan Supabase
              belum diatur di <code className="font-mono">.env.local</code>.
            </p>
          </div>
        ) : null}

        <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl bg-card" />}>
          <CatalogFilters
            categories={categories}
            activeCategory={activeCategory}
            initialSearch={searchQuery}
          />
        </Suspense>

        {bikes.length > 0 ? (
          <BikeDetailSheetProvider>
            <section
              aria-label="Daftar model sepeda"
              className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
            >
              {bikes.map((bike) => (
                <BikeCard key={bike.id} bike={bike} />
              ))}
            </section>
          </BikeDetailSheetProvider>
        ) : (
          <section className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
              <Bike className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold text-foreground">
              Sepeda tidak ditemukan
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              Coba kata kunci atau kategori lain.
            </p>
            <Link
              href="/katalog"
              className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" />
              Tampilkan semua
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
