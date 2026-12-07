import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Bike,
  CalendarCheck2,
  LogOut,
  Shield,
  User,
} from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { ProfileForm } from "@/components/auth/profile-form";
import { MobilePageHeader } from "@/components/layout/mobile-page-header";
import { InstallAppCard } from "@/components/pwa/install-app-card";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Profil Saya",
  description: "Kelola informasi akun dan kontak penyewaan sepeda Kayuh kamu.",
};

export default async function ProfilePage() {
  const { user, profile } = await requireUser("/profile");
  const isAdmin = profile.role === "admin";

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <MobilePageHeader title="Profil" />
      <header className="sticky top-0 z-30 hidden border-b border-border/80 bg-background/90 backdrop-blur-md md:block">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Beranda
          </Link>

          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Bike className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">
              Go.Windy
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <User className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate font-display text-xl font-semibold tracking-tight sm:text-2xl">
                    {profile.full_name || "Pelanggan Go.Windy"}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                    {isAdmin ? (
                      <>
                        <Shield className="h-3 w-3 text-primary" />
                        Admin
                      </>
                    ) : (
                      "Pelanggan"
                    )}
                  </span>
                </div>
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/bookings"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                <CalendarCheck2 className="h-4 w-4" />
                Pesanan Saya
              </Link>
              {isAdmin ? (
                <Link
                  href="/admin"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Shield className="h-4 w-4" />
                  Panel Admin
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            Informasi Pribadi
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pastikan nama dan nomor WhatsApp aktif agar petugas mudah
            menghubungi saat pengambilan sepeda.
          </p>

          <div className="mt-6">
            <ProfileForm
              email={user.email ?? ""}
              initialFullName={profile.full_name}
              initialPhone={profile.phone ?? ""}
            />
          </div>
        </section>

        <InstallAppCard />

        <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Keluar dari Akun
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Akhiri sesi aktif kamu di perangkat ini.
            </p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/15 sm:w-auto"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
