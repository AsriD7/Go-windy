import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Bike,
  CheckCircle2,
  Search,
  Shield,
  CalendarCheck2,
} from "lucide-react";
import { HomeBikeCard } from "@/components/catalog/home-bike-card";
import { BikeDetailSheetProvider } from "@/components/catalog/bike-detail-sheet";
import { SiteHeader } from "@/components/layout/site-header";
import { getOptionalAuth } from "@/lib/auth";
import { getCatalogData } from "@/lib/catalog";

export default async function HomePage() {
  const [auth, catalog] = await Promise.all([
    getOptionalAuth(),
    getCatalogData(),
  ]);
  const isAdmin = auth?.profile.role === "admin";
  const firstName = auth?.profile.full_name?.split(" ")[0] ?? "";
  const featuredBikes = catalog.bikes.slice(0, 8);
  const categories = catalog.categories;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Top bar mobile: sapaan + notifikasi */}
      <header className="flex items-center justify-between px-4 pt-5 md:hidden">
        <div className="min-w-0">
          <p className="truncate font-display text-2xl font-semibold tracking-tight text-primary">
            Go.Windy
          </p>
          <p className="mt-0.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            {auth ? `Selamat datang, ${firstName || "Sobat"}` : "Selamat datang"}
          </p>
        </div>
        <button
          type="button"
          aria-label="Notifikasi"
          className="flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
        >
          <Bell className="h-5 w-5" />
        </button>
      </header>

      <SiteHeader activePath="home" />

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-4 sm:px-6 sm:pt-10">
        {/* Heading */}
        <h1 className="hidden font-display text-3xl leading-tight font-semibold tracking-tight text-foreground sm:text-4xl md:block">
          Mau gowes ke mana?
        </h1>

        {/* Hero hijau tua */}
        <section className="mt-4 hidden overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8 md:block">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-[11px] font-bold tracking-wide text-lime-foreground uppercase">
            Sedikit jeda, banyak cerita
          </span>
          <h2 className="mt-4 max-w-md font-display text-2xl leading-tight font-semibold tracking-tight sm:text-4xl">
            Kayuh harimu. Temukan ritmemu.
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-primary-foreground/80">
            Pilih sepeda favorit, sewa per jam. Lebih seru kalau berangkat
            bersama.
          </p>
        </section>

        {/* Search */}
        <form action="/katalog" className="md:mt-4">
          <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 shadow-xs focus-within:border-primary/40">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="search"
              name="q"
              placeholder="Cari nama atau model sepeda"
              className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>
        </form>

        {/* Filter chips kategori */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href="/katalog"
            className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Semua
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/katalog?kategori=${category.slug}`}
              className="shrink-0 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/40"
            >
              {category.name}
            </Link>
          ))}
        </div>

        {/* Carousel sepeda pilihan */}
        <section className="mt-7">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-semibold tracking-tight">
              Teman gowes pilihan
            </h2>
            <Link
              href="/katalog"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Lihat semua
            </Link>
          </div>

          {featuredBikes.length > 0 ? (
            <BikeDetailSheetProvider>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {featuredBikes.slice(0, 4).map((bike) => (
                  <HomeBikeCard key={bike.id} bike={bike} />
                ))}
              </div>
            </BikeDetailSheetProvider>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              Belum ada sepeda yang tersedia saat ini.
            </div>
          )}

          <p className="mt-2 text-[11px] text-muted-foreground">
            Ketersediaan akhir dicek sesuai jadwal sewa.
          </p>
        </section>

        {/* CTA untuk pengguna belum login (desktop/fallback) */}
        {!auth ? (
          <section className="mt-8 flex flex-col gap-3 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Buat akun untuk mulai memesan
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Ketersediaan diverifikasi per unit fisik, bebas bentrok jadwal.
                </p>
              </div>
            </div>
            <Link
              href="/register"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Daftar Sekarang
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        ) : (
          <section className="mt-8 flex flex-col gap-3 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                {isAdmin ? (
                  <Shield className="h-5 w-5" />
                ) : (
                  <CalendarCheck2 className="h-5 w-5" />
                )}
              </span>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  {isAdmin ? "Kelola operasional" : "Lanjutkan perjalananmu"}
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {isAdmin
                    ? "Pantau booking dan verifikasi pembayaran di panel admin."
                    : "Cek status pesanan dan riwayat penyewaan sepedamu."}
                </p>
              </div>
            </div>
            <Link
              href={isAdmin ? "/admin" : "/bookings"}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              {isAdmin ? "Buka Panel Admin" : "Lihat Pesanan Saya"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        )}

        {/* Fallback ikon bike untuk konsistensi bila perlu */}
        <span className="sr-only">
          <Bike className="h-4 w-4" />
        </span>
      </main>
    </div>
  );
}
