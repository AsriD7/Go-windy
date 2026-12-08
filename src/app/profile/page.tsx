import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Bike,
  CalendarCheck2,
  LogOut,
  MessageCircle,
  Phone,
  Shield,
  User,
} from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { PasskeyManager } from "@/components/auth/passkey-manager";
import { ProfileForm } from "@/components/auth/profile-form";
import { ProfileFeedbackCard } from "@/components/feedback/profile-feedback-card";
import { MobilePageHeader } from "@/components/layout/mobile-page-header";
import { InstallAppCard } from "@/components/pwa/install-app-card";
import { requireUser } from "@/lib/auth";
import { getRentalRules } from "@/lib/catalog";
import { getCustomerFeedbacks } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/server";
import { buildAdminWhatsAppUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Profil Saya",
  description: "Kelola informasi akun dan kontak penyewaan sepeda Kayuh kamu.",
};

export default async function ProfilePage() {
  const [{ user, profile }, rulesResult] = await Promise.all([
    requireUser("/profile"),
    getRentalRules(),
  ]);
  const [feedbacks, passkeysRes] = await Promise.all([
    getCustomerFeedbacks(user.id),
    (await createClient())
      .from("passkey_credentials")
      .select("id, device_label, created_at, last_used_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);
  const passkeys = passkeysRes.data ?? [];
  const isAdmin = profile.role === "admin";
  const adminWaUrl = buildAdminWhatsAppUrl(
    rulesResult.rules.admin_whatsapp,
    `Halo Admin Go.Windy, saya ${profile.full_name || user.email || "pelanggan"} ingin bertanya mengenai sewa sepeda.`
  );
  const adminPhone = rulesResult.rules.admin_phone;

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

        {(adminWaUrl || adminPhone) && (
          <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Bantuan &amp; Kontak Admin
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Butuh bantuan jadwal, ketersediaan unit, atau kendala di jalan?
                Hubungi petugas Go.Windy.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {adminWaUrl && (
                <a
                  href={adminWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/15 sm:flex-initial dark:text-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Admin
                </a>
              )}
              {adminPhone && (
                <a
                  href={`tel:${adminPhone.replace(/[^0-9+]/g, "")}`}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary sm:flex-initial"
                >
                  <Phone className="h-4 w-4" />
                  Telepon
                </a>
              )}
            </div>
          </section>
        )}

        <section className="rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            Login Sidik Jari
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola passkey untuk masuk cepat dengan sidik jari atau Face ID.
          </p>
          <div className="mt-5">
            <PasskeyManager passkeys={passkeys} />
          </div>
        </section>

        <div id="masukan">
          <ProfileFeedbackCard feedbacks={feedbacks} />
        </div>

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
