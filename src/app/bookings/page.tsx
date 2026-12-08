import type { Metadata } from "next";
import Link from "next/link";
import { Bike, Plus } from "lucide-react";
import { BookingDetailSheetProvider } from "@/components/bookings/booking-detail-sheet";
import { BookingListClient } from "@/components/bookings/booking-list-client";
import { MobilePageHeader } from "@/components/layout/mobile-page-header";
import { SiteHeader } from "@/components/layout/site-header";
import { requireUser } from "@/lib/auth";
import { getCustomerBookings } from "@/lib/bookings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pesanan Saya",
  description:
    "Pantau status pembayaran, batas waktu hold unit, jadwal pengambilan, dan riwayat penyewaan sepeda Anda.",
};

export default async function BookingsPage() {
  const auth = await requireUser("/bookings");
  const bookings = await getCustomerBookings(auth.user.id);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <MobilePageHeader
        title="Pesanan"
        right={
          <Link
            href="/katalog"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Sewa</span>
          </Link>
        }
      />
      <SiteHeader />

      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-20 pt-4 sm:px-6 md:pt-10">
        <div className="hidden flex-row items-end justify-between gap-4 md:flex">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Riwayat & Status Sewa
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Pesanan Saya
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Selesaikan pembayaran sebelum waktu hold habis, pantau verifikasi
              admin, dan cek detail unit yang Anda sewa.
            </p>
          </div>

          <Link
            href="/katalog"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            <span>Sewa Sepeda</span>
            <Bike className="h-4 w-4" />
          </Link>
        </div>

        <BookingDetailSheetProvider>
          <BookingListClient bookings={bookings} />
        </BookingDetailSheetProvider>
      </main>
    </div>
  );
}
