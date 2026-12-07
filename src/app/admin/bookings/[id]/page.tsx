import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, FileText, X } from "lucide-react";
import {
  rejectPaymentAction,
  updateRentalStatusAction,
  verifyPaymentAction,
} from "@/actions/admin";
import { getAdminBookingById } from "@/lib/admin";
import {
  BOOKING_STATUS_META,
  PAYMENT_STATUS_META,
  RENTAL_STATUS_META,
  formatBookingDateTime,
  formatBookingTimeRange,
} from "@/lib/booking-status";
import { formatRupiah } from "@/lib/format";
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

  const bookingMeta = BOOKING_STATUS_META[booking.booking_status];
  const paymentMeta = PAYMENT_STATUS_META[booking.payment_status];
  const rentalMeta = RENTAL_STATUS_META[booking.rental_status];
  const canVerify = booking.booking_status === "pending_verification";
  const proofUrl = booking.payment?.proof_signed_url ?? null;

  return (
    <div className="space-y-5">
      <Link
        href="/admin/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke daftar booking
      </Link>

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
                <a href={proofUrl} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={proofUrl}
                    alt="Bukti pembayaran"
                    className="max-h-80 w-full rounded-xl border border-border object-contain"
                  />
                </a>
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
            <form action={updateRentalStatusAction} className="mt-3 space-y-2 border-t border-border/70 pt-3">
              <input type="hidden" name="bookingId" value={booking.id} />
              <label className="block text-xs font-medium text-muted-foreground">
                Status penyewaan
              </label>
              <div className="flex gap-2">
                <select
                  name="rentalStatus"
                  defaultValue={booking.rental_status}
                  className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none"
                >
                  <option value="not_picked_up">Belum diambil</option>
                  <option value="rented">Sedang disewa</option>
                  <option value="awaiting_return">Menunggu pengembalian</option>
                  <option value="completed">Selesai</option>
                  <option value="overdue">Terlambat</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  Simpan
                </button>
              </div>
            </form>
          ) : null}
        </section>
      </div>
    </div>
  );
}
