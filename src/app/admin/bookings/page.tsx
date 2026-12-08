import Link from "next/link";
import { AlertOctagon, Clock, Search } from "lucide-react";
import { getAdminBookings } from "@/lib/admin";
import {
  BOOKING_STATUS_META,
  RENTAL_STATUS_META,
  formatBookingDateTime,
  getBookingLateInfo,
} from "@/lib/booking-status";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BookingStatus, RentalStatus } from "@/types/database";

export const metadata = { title: "Booking Admin" };

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; rental?: string; q?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status ?? "all") as BookingStatus | "all";
  const rental = (params.rental ?? "all") as RentalStatus | "all";
  const search = params.q ?? "";

  const bookings = await getAdminBookings({
    status: rental === "overdue" ? "confirmed" : status,
    rentalStatus: rental,
    search,
  });

  const tabs: {
    key: string;
    label: string;
    status?: BookingStatus;
    rental?: RentalStatus;
    isDanger?: boolean;
  }[] = [
    { key: "all", label: "Semua" },
    { key: "overdue", label: "Terlambat", rental: "overdue", isDanger: true },
    { key: "pending_payment", label: "Belum Bayar", status: "pending_payment" },
    {
      key: "pending_verification",
      label: "Menunggu Verifikasi",
      status: "pending_verification",
    },
    { key: "confirmed", label: "Terkonfirmasi", status: "confirmed" },
    { key: "rejected", label: "Ditolak", status: "rejected" },
  ];

  const activeTabKey = rental === "overdue" ? "overdue" : status;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Booking
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola, verifikasi, dan pantau pengembalian pesanan pelanggan.
        </p>
      </div>

      <form className="relative" role="search">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          name="q"
          defaultValue={search}
          placeholder="Cari kode booking, nama, atau unit"
          className="h-11 w-full rounded-xl border border-border bg-card pl-11 pr-4 text-sm focus:border-primary/40 focus:outline-none"
        />
        {status !== "all" ? (
          <input type="hidden" name="status" value={status} />
        ) : null}
        {rental !== "all" ? (
          <input type="hidden" name="rental" value={rental} />
        ) : null}
      </form>

      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => {
          const active = activeTabKey === tab.key;
          const query = new URLSearchParams();
          if (tab.status) query.set("status", tab.status);
          if (tab.rental) query.set("rental", tab.rental);
          if (search) query.set("q", search);
          const href = `/admin/bookings${query.toString() ? `?${query}` : ""}`;
          return (
            <Link
              key={tab.key}
              href={href}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors",
                active
                  ? tab.isDanger
                    ? "bg-destructive text-white"
                    : "bg-primary text-primary-foreground"
                  : tab.isDanger
                    ? "border border-destructive/35 bg-destructive/5 text-destructive hover:bg-destructive/10"
                    : "border border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {bookings.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          Tidak ada booking yang cocok.
        </p>
      ) : (
        <div className="space-y-3">
          {bookings.map((row) => {
            const meta = BOOKING_STATUS_META[row.booking_status];
            const rentalMeta = RENTAL_STATUS_META[row.rental_status];
            const lateInfo = getBookingLateInfo(row);
            return (
              <Link
                key={row.id}
                href={`/admin/bookings/${row.id}`}
                className={cn(
                  "block rounded-2xl border bg-card p-4 shadow-xs transition-colors",
                  lateInfo.isCurrentlyOverdue
                    ? "border-destructive/50 bg-destructive/[0.03] hover:border-destructive"
                    : "border-border hover:border-primary/40"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-muted-foreground">
                      {row.booking_code}
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-foreground">
                      {row.customer_name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatBookingDateTime(row.start_time)} / {row.item_count} unit
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        meta.badgeClassName
                      )}
                    >
                      {meta.label}
                    </span>
                    {row.booking_status === "confirmed" ? (
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          rentalMeta.badgeClassName
                        )}
                      >
                        {rentalMeta.label}
                      </span>
                    ) : null}
                  </div>
                </div>

                {lateInfo.isCurrentlyOverdue ? (
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-[11px] font-semibold text-destructive">
                    <AlertOctagon className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Terlambat mengembalikan ({lateInfo.lateLabel}) &middot; Batas{" "}
                      {formatBookingDateTime(row.end_time)}
                    </span>
                  </div>
                ) : lateInfo.wasReturnedLate ? (
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>Dikembalikan terlambat {lateInfo.lateLabel}</span>
                  </div>
                ) : null}

                <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5">
                  <span className="text-xs text-muted-foreground">
                    {row.unit_codes.join(", ")}
                  </span>
                  <span className="text-sm font-bold text-primary">
                    {formatRupiah(row.total_amount)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
