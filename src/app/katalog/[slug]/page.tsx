import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Bike,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Clock,
  Info,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { AddToCartPanel } from "@/components/catalog/add-to-cart-panel";
import { MobilePageHeader } from "@/components/layout/mobile-page-header";
import { SiteHeader } from "@/components/layout/site-header";
import { getBikeDetailBySlug } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
import type { Json } from "@/types/database";

interface BikeDetailPageProps {
  params: Promise<{ slug: string }>;
}

const SPEC_LABELS: Record<string, string> = {
  frame: "Rangka",
  gear: "Transmisi",
  wheel: "Ukuran Roda",
  motor: "Motor",
  battery: "Baterai",
  brake: "Sistem Rem",
  brakes: "Sistem Rem",
  suspension: "Suspensi",
  weight: "Berat",
  range: "Jarak Tempuh",
  color: "Warna",
  size: "Ukuran",
};

function parseBikeSpecs(specs: Json): Array<{ key: string; label: string; value: string }> {
  if (!specs || typeof specs !== "object" || Array.isArray(specs)) {
    return [];
  }
  const entries: Array<{ key: string; label: string; value: string }> = [];
  for (const [rawKey, rawVal] of Object.entries(specs)) {
    if (rawVal === null || rawVal === undefined) continue;
    const value = String(rawVal).trim();
    if (!value) continue;
    const normalizedKey = rawKey.trim().toLowerCase();
    const label =
      SPEC_LABELS[normalizedKey] ??
      rawKey
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    entries.push({ key: rawKey, label, value });
  }
  return entries;
}

export async function generateMetadata({
  params,
}: BikeDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getBikeDetailBySlug(slug);
  if (!detail) return { title: "Sepeda Tidak Ditemukan" };
  return {
    title: detail.bike.name,
    description:
      detail.bike.description ??
      `Sewa ${detail.bike.name} (${detail.bike.category.name}) mulai ${formatRupiah(detail.bike.hourly_rate)} per jam.`,
  };
}

export default async function BikeDetailPage({ params }: BikeDetailPageProps) {
  const { slug } = await params;
  const detail = await getBikeDetailBySlug(slug);
  if (!detail) notFound();

  const { bike, rules, isPreviewMode } = detail;
  const specItems = parseBikeSpecs(bike.specs);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <MobilePageHeader title={bike.name} backHref="/katalog" />
      <SiteHeader activePath="catalog" />

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-5 sm:px-6 sm:pt-8">
        {/* Breadcrumb navigasi (desktop) */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 hidden items-center gap-1.5 text-xs font-medium text-muted-foreground md:flex"
        >
          <Link
            href="/katalog"
            className="transition-colors hover:text-foreground"
          >
            Katalog
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          <Link
            href={`/katalog?kategori=${encodeURIComponent(bike.category.slug)}`}
            className="transition-colors hover:text-foreground"
          >
            {bike.category.name}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          <span className="truncate text-foreground">{bike.name}</span>
        </nav>

        {isPreviewMode ? (
          <div
            role="status"
            className="mb-6 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900"
          >
            <Info className="h-4 w-4 shrink-0" />
            <p>Menampilkan data pratinjau karena Supabase belum dikonfigurasi.</p>
          </div>
        ) : null}

        {/* Layout 2 kolom profesional di desktop, alur prioritas booking di mobile */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Kolom kiri atas: Galeri visual & ringkasan produk */}
          <section className="space-y-6 lg:col-span-7">
            <div className="relative aspect-16/10 w-full overflow-hidden rounded-3xl border border-border/80 bg-secondary/50">
              {bike.image_url ? (
                <div
                  role="img"
                  aria-label={bike.name}
                  style={{ backgroundImage: `url(${bike.image_url})` }}
                  className="h-full w-full bg-cover bg-center"
                />
              ) : (
                <div className="relative flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_top,#ffffff_0%,#eef1ec_70%,#e6ebe4_100%)] p-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border/80 bg-card/90 text-primary shadow-xs">
                    <Bike className="h-8 w-8" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-foreground">
                    {bike.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Foto unit belum diunggah
                  </p>
                </div>
              )}

              <span className="absolute left-4 top-4 inline-flex items-center rounded-full bg-card/92 px-3 py-1 text-xs font-semibold text-primary shadow-xs backdrop-blur-xs">
                {bike.category.name}
              </span>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="font-mono uppercase tracking-wider text-primary">
                    {bike.category.code}
                  </span>
                  <span aria-hidden="true">&bull;</span>
                  <span>{bike.category.name}</span>
                  <span aria-hidden="true">&bull;</span>
                  <span>{bike.stock} unit tersedia di armada</span>
                </div>

                <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {bike.name}
                </h1>
              </div>

              {bike.description ? (
                <p className="max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {bike.description}
                </p>
              ) : null}
            </div>

            {/* Sorotan aturan operasional */}
            <div className="grid grid-cols-3 divide-x divide-border/80 rounded-2xl border border-border/80 bg-card/70">
              <div className="px-3.5 py-3 sm:px-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate">Operasional</span>
                </div>
                <p className="mt-1 text-xs font-semibold tabular-nums text-foreground sm:text-sm">
                  {rules.open_time} &ndash; {rules.close_time}
                </p>
              </div>

              <div className="px-3.5 py-3 sm:px-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate">Durasi Sewa</span>
                </div>
                <p className="mt-1 text-xs font-semibold tabular-nums text-foreground sm:text-sm">
                  {rules.min_rental_hours} &ndash; {rules.max_rental_hours} jam
                </p>
              </div>

              <div className="px-3.5 py-3 sm:px-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate">Perawatan</span>
                </div>
                <p className="mt-1 text-xs font-semibold tabular-nums text-foreground sm:text-sm">
                  +{rules.buffer_minutes} mnt jeda
                </p>
              </div>
            </div>
          </section>

          {/* Kolom kanan (sticky di desktop, muncul tepat setelah intro di mobile) */}
          <div className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
            <div className="lg:sticky lg:top-24">
              <AddToCartPanel
                bike={{
                  bikeId: bike.id,
                  bikeName: bike.name,
                  bikeSlug: bike.slug,
                  categoryName: bike.category.name,
                  categoryCode: bike.category.code,
                  hourlyRate: bike.hourly_rate,
                  imageUrl: bike.image_url,
                }}
                rules={rules}
                stock={bike.stock}
              />
            </div>
          </div>

          {/* Kolom kiri bawah: Spesifikasi & Ketentuan */}
          <section className="space-y-6 lg:col-span-7 lg:col-start-1 lg:row-start-2">
            {specItems.length > 0 ? (
              <div className="space-y-3 border-t border-border/80 pt-6">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <SlidersHorizontal className="h-4 w-4 text-primary" />
                  Spesifikasi Unit
                </h2>

                <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {specItems.map((spec) => (
                    <div
                      key={spec.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/80 px-4 py-3"
                    >
                      <dt className="text-xs text-muted-foreground">
                        {spec.label}
                      </dt>
                      <dd className="text-right text-xs font-semibold text-foreground sm:text-sm">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}

            {/* Ketentuan sewa & pembatalan */}
            <div className="border-t border-border/80 pt-6">
              <details className="group rounded-2xl border border-border/80 bg-card/70">
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/40 [&::-webkit-details-marker]:hidden">
                  <span>Ketentuan sewa &amp; kebijakan pembatalan</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="space-y-4 border-t border-border/70 px-4 py-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  <div>
                    <p className="font-semibold text-foreground">
                      Ketentuan Sewa
                    </p>
                    <p className="mt-1 whitespace-pre-line">
                      {rules.rental_policy}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">
                      Kebijakan Pembatalan
                    </p>
                    <p className="mt-1 whitespace-pre-line">
                      {rules.refund_policy}
                    </p>
                  </div>
                </div>
              </details>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
