import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertOctagon,
  ArrowLeft,
  Check,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  MapPin,
  Phone,
  X,
} from "lucide-react";
import {
  rejectPaymentAction,
  verifyPaymentAction,
} from "@/actions/admin";
import { RentalStatusControl } from "@/components/admin/rental-status-control";
import { RentalCountdown } from "@/components/bookings/rental-countdown";
import { ImagePreviewTrigger } from "@/components/ui/image-preview-modal";
import { getAdminBookingById } from "@/lib/admin";
import {
  BOOKING_STATUS_META,
  PAYMENT_STATUS_META,
  RENTAL_STATUS_META,
  formatBookingDateTime,
  formatBookingTimeRange,
  getBookingLateInfo,
  isActiveRentalStatus,
} from "@/lib/booking-status";
import { formatRupiah } from "@/lib/format";
import { getLocationMapsHref, getPrimaryLocation } from "@/lib/locations";
import { cn } from "@/lib/utils";

export const metadata = { title: "Detail Booking Admin" };

export default async function AdminBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const booking = await getAdminBookingById(id);
  if (!booking) notFound();

  const pickupLocation =
    booking.booking_status === "confirmed" ? await getPrimaryLocation() : null;

  const bookingMeta = BOOKING_STATUS_META[booking.booking_status];
  const paymentMeta = PAYMENT_STATUS_META[booking.payment_status];
  const rentalMeta = RENTAL_STATUS_META[booking.rental_status];
  const lateInfo = getBookingLateInfo(booking);
  const isActiveRental =
    booking.booking_status === "confirmed" &&
    isActiveRentalStatus(booking.rental_status);
  const canVerify = booking.booking_status === "pending_verification";
  const proofUrl = booking.payment?.proof_signed_url ?? null;
  const customerPhone = booking.customer?.phone?.trim() || null;

  return (
    <div className="space-y-5">
      <Link
        href="/admin/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke daftar booking
      </Link>

      {lateInfo.isCurrentlyOverdue ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-destructive text-white">
              <AlertOctagon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">
                Pelanggan Terlambat Mengembalikan Unit ({lateInfo.lateLabel})
              </p>
              <p className="mt-0.5 text-xs text-destructive/90">
                Batas pengembalian berakhir pada{" "}
                {formatBookingDateTime(booking.end_time)}. Segera hubungi
                pelanggan atau tandai selesai saat unit sudah diterima.
              </p>
            </div>
          </div>
          {customerPhone ? (
            <a
              href={`tel:${customerPhone}`}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-destructive px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Phone className="h-3.5 w-3.5" />
              Hubungi {customerPhone}
            </a>
          ) : null}
        </div>
      ) : lateInfo.wasReturnedLate ? (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-900 dark:text-amber-200">
          <Clock className="h-4 w-4 shrink-0" />
          <span>
            Unit dikembalikan terlambat {lateInfo.lateLabel} dari batas jadwal ({" "}
            {formatBookingDateTime(booking.end_time)}).
          </span>
        </div>
      ) : null}

      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-sm font-semibold text-foreground">
              {booking.booking_code}
            </p>
            <h1 className="mt-1 font-display text-xl font-semibold tracking-tight sm:text-2xl">
              {booking.customer?.full_name || "Pelanggan"}
            </h1>
            <p className="text-xs text-muted-foreground">
              {booking.customer?.phone || "-"} / dibuat{" "}
              {formatBookingDateTime(booking.created_at)}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className={cn("rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", bookingMeta.badgeClassName)}>
              {bookingMeta.label}
            </span>
            <span className={cn("rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", paymentMeta.badgeClassName)}>
              Bayar: {paymentMeta.label}
            </span>
            <span className={cn("rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", rentalMeta.badgeClassName)}>
              {rentalMeta.label}
            </span>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border/70 pt-4 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Jadwal</dt>
            <dd className="font-medium text-foreground">
              {formatBookingDateTime(booking.start_time)}
            </dd>
            <dd className="text-xs text-muted-foreground">
              {formatBookingTimeRange(booking.start_time, booking.end_time)} / {booking.duration_hours} jam
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Total</dt>
            <dd className="font-display text-lg font-bold text-primary">
              {formatRupiah(booking.total_amount)}
            </dd>
          </div>
        </dl>

        {pickupLocation ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5 text-xs">
            <div className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">
                <strong className="font-semibold text-foreground">
                  {pickupLocation.name}
                </strong>{" "}
                &middot; {pickupLocation.address}
              </span>
            </div>
            {getLocationMapsHref(pickupLocation) ? (
              <a
                href={getLocationMapsHref(pickupLocation)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
              >
                Maps
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : null}
          </div>
        ) : null}

        {isActiveRental ? (
          <div className="mt-4">
            <RentalCountdown
              bookingId={booking.id}
              bookingCode={booking.booking_code}
              startTime={booking.start_time}
              endTime={booking.end_time}
              rentalStatus={booking.rental_status}
              variant="compact"
              enableToastAlerts={false}
            />
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Bukti pembayaran */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-foreground">Bukti pembayaran</h2>

          {proofUrl ? (
            <div className="mt-3 space-y-3">
              {proofUrl.toLowerCase().split("?")[0].endsWith(".pdf") ? (
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-border bg-secondary/40 p-4 hover:bg-secondary/70"
                >
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">Buka dokumen PDF</span>
                </a>
              ) : (
                <ImagePreviewTrigger
                  src={proofUrl}
                  alt="Bukti pembayaran"
                  title={`Bukti Pembayaran â€” ${booking.booking_code}`}
                  className="w-full cursor-zoom-in overflow-hidden rounded-xl border border-border bg-background"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={proofUrl}
                    alt="Bukti pembayaran"
                    className="max-h-80 w-full object-contain transition-opacity group-hover:opacity-90"
                  />
                  <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-md bg-black/70 px-2.5 py-1 text-xs font-medium text-white opacity-90 transition-opacity group-hover:opacity-100">
                    <Eye className="h-3.5 w-3.5" />
                    Perbesar
                  </span>
                </ImagePreviewTrigger>
              )}

              {booking.payment?.notes ? (
                <p className="text-xs italic text-muted-foreground">
                  Catatan: {booking.payment.notes}
                </p>
              ) : null}

              {canVerify ? (
                <div className="space-y-2.5 border-t border-border/70 pt-3">
                  <form action={verifyPaymentAction}>
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <button
                      type="submit"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90"
                    >
                      <Check className="h-4 w-4" /> Verifikasi pembayaran
                    </button>
                  </form>
                  <form action={rejectPaymentAction} className="space-y-2">
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <input
                      name="reason"
                      placeholder="Alasan penolakan (opsional)"
                      className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-destructive focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-destructive/10 text-sm font-semibold text-destructive hover:bg-destructive/15"
                    >
                      <X className="h-4 w-4" /> Tolak pembayaran
                    </button>
                  </form>
                </div>
              ) : (
                <p className="flex items-center gap-1.5 rounded-xl bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" /> Verifikasi hanya tersedia saat menunggu verifikasi.
                </p>
              )}
            </div>
          ) : (
            <p className="mt-3 rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center text-sm text-muted-foreground">
              Belum ada bukti pembayaran diunggah.
            </p>
          )}
        </section>

        {/* Unit + status sewa */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-foreground">
            Unit ({booking.items.length})
          </h2>
          <ul className="mt-3 divide-y divide-border/70">
            {booking.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{item.bike_name}</p>
                  <p className="text-[11px] text-muted-foreground">{item.unit_code}</p>
                </div>
                <span className="text-sm font-semibold text-foreground">{formatRupiah(item.subtotal)}</span>
              </li>
            ))}
          </ul>

          {booking.booking_status === "confirmed" ? (
            <RentalStatusControl
              bookingId={booking.id}
              currentStatus={booking.rental_status}
              pickedUpAt={booking.picked_up_at}
              returnedAt={booking.returned_at}
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}
