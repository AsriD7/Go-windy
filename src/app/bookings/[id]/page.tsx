import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BookingDetailClient } from "@/components/bookings/booking-detail-client";
import { MobilePageHeader } from "@/components/layout/mobile-page-header";
import { SiteHeader } from "@/components/layout/site-header";
import { requireUser } from "@/lib/auth";
import { getCustomerBookingById } from "@/lib/bookings";
import { getRentalRules } from "@/lib/catalog";
import { getBookingFeedback } from "@/lib/feedback";
import { getPrimaryLocation } from "@/lib/locations";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail Pesanan",
  description:
    "Lihat status pembayaran, batas waktu hold unit, instruksi transfer/QRIS, unggah bukti bayar, dan rincian sewa sepeda Anda.",
};

interface BookingDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function BookingDetailPage({
  params,
}: BookingDetailPageProps) {
  const { id } = await params;
  const auth = await requireUser(`/bookings/${id}`);

  const [booking, rulesResult, feedback] = await Promise.all([
    getCustomerBookingById(id, auth.user.id),
    getRentalRules(),
    getBookingFeedback(id, auth.user.id),
  ]);

  if (!booking) {
    notFound();
  }

  const pickupLocation =
    booking.booking_status === "confirmed" ? await getPrimaryLocation() : null;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <MobilePageHeader title="Detail Pesanan" backHref="/bookings" />
      <SiteHeader />

      <main className="mx-auto max-w-2xl space-y-5 px-4 pb-20 pt-6 sm:px-6 sm:pt-8">
        <div>
          <Link
            href="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Pesanan
          </Link>
        </div>

        <BookingDetailClient
          booking={booking}
          cancelWindowMinutes={rulesResult.rules.cancel_window_minutes}
          rentalPolicy={rulesResult.rules.rental_policy}
          refundPolicy={rulesResult.rules.refund_policy}
          adminWhatsapp={rulesResult.rules.admin_whatsapp}
          pickupLocation={pickupLocation}
          feedback={feedback}
        />
      </main>
    </div>
  );
}
