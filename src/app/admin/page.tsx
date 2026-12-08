import Link from "next/link";
import {
  AlertOctagon,
  ArrowRight,
  Bike,
  CalendarCheck2,
  CircleDollarSign,
  Clock,
  MessageSquare,
  Users,
} from "lucide-react";
import { getAdminBookings, getAdminDashboardStats } from "@/lib/admin";
import { getUnreadFeedbackCount } from "@/lib/feedback";
import { formatRupiah } from "@/lib/format";
import {
  BOOKING_STATUS_META,
  formatBookingDateTime,
  getBookingLateInfo,
} from "@/lib/booking-status";
import { cn } from "@/lib/utils";

export const metadata = { title: "Ringkasan Admin" };

export default async function AdminDashboardPage() {
  const [stats, recent, unreadFeedbackCount] = await Promise.all([
    getAdminDashboardStats(),
    getAdminBookings(),
    getUnreadFeedbackCount(),
  ]);

  const cards = [
    {
      label: "Total Booking",
      value: String(stats.totalBookings),
      icon: CalendarCheck2,
      tone: "text-primary",
      bg: "bg-accent",
    },
    {
      label: "Menunggu Verifikasi",
      value: String(stats.pendingVerification),
      icon: Clock,
      tone: "text-amber-700",
      bg: "bg-amber-500/15",
    },
    {
      label: "Sedang Disewa",
      value: String(stats.activeRentals),
      icon: Bike,
      tone: "text-primary",
      bg: "bg-accent",
    },
    {
      label: "Pendapatan Terverifikasi",
      value: formatRupiah(stats.revenueVerified),
      icon: CircleDollarSign,
      tone: "text-primary",
      bg: "bg-lime/40",
    },
    {
      label: "Pelanggan",
      value: String(stats.totalCustomers),
      icon: Users,
      tone: "text-primary",
      bg: "bg-accent",
    },
    {
      label: "Unit Tersedia",
      value: `${stats.availableUnits}/${stats.totalUnits}`,
      icon: Bike,
      tone: "text-primary",
      bg: "bg-accent",
    },
  ];

  const overdueRows = recent
    .map((b) => ({ row: b, lateInfo: getBookingLateInfo(b) }))
    .filter((item) => item.lateInfo.isCurrentlyOverdue)
    .slice(0, 5);

  const pendingRows = recent
    .filter((b) => b.booking_status === "pending_verification")
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Ringkasan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pantau operasional penyewaan sepeda hari ini.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          const showOverdueBadge =
            card.label === "Sedang Disewa" && stats.overdueRentals > 0;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-border bg-card p-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl",
                    card.bg,
                    card.tone
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                {showOverdueBadge ? (
                  <Link
                    href="/admin/bookings?rental=overdue"
                    className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive hover:bg-destructive/15"
                  >
                    <AlertOctagon className="h-3 w-3" />
                    {stats.overdueRentals} terlambat
                  </Link>
                ) : null}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{card.label}</p>
              <p className="mt-0.5 font-display text-xl font-bold tracking-tight text-foreground">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {overdueRows.length > 0 ? (
        <section className="rounded-2xl border border-destructive/40 bg-destructive/[0.04] p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-destructive" />
              <h2 className="text-sm font-semibold text-destructive">
                Terlambat Pengembalian ({stats.overdueRentals})
              </h2>
            </div>
            <Link
              href="/admin/bookings?rental=overdue"
              className="inline-flex items-center gap-1 text-xs font-semibold text-destructive hover:underline"
            >
              Lihat semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ul className="mt-3 divide-y divide-destructive/15">
            {overdueRows.map(({ row, lateInfo }) => (
              <li key={row.id}>
                <Link
                  href={`/admin/bookings/${row.id}`}
                  className="flex items-center justify-between gap-3 py-3 transition-colors hover:opacity-80"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {row.customer_name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {row.booking_code} &middot; Batas{" "}
                      {formatBookingDateTime(row.end_time)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-[11px] font-semibold text-destructive">
                      +{lateInfo.lateLabel}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {unreadFeedbackCount > 0 ? (
        <section className="flex flex-col gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/[0.05] p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
              <MessageSquare className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {unreadFeedbackCount} Keluhan / Masukan Baru
              </p>
              <p className="text-xs text-muted-foreground">
                Ada masukan pelanggan yang belum ditinjau.
              </p>
            </div>
          </div>
          <Link
            href="/admin/feedback?status=new"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Tinjau Masukan
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      ) : null}

      <section className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            Perlu Diverifikasi
          </h2>
          <Link
            href="/admin/bookings?status=pending_verification"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Lihat semua
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {pendingRows.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border bg-background px-4 py-6 text-center text-sm text-muted-foreground">
            Tidak ada pembayaran menunggu verifikasi.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border/70">
            {pendingRows.map((row) => {
              const meta = BOOKING_STATUS_META[row.booking_status];
              return (
                <li key={row.id}>
                  <Link
                    href={`/admin/bookings/${row.id}`}
                    className="flex items-center justify-between gap-3 py-3 transition-colors hover:text-primary"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {row.customer_name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {row.booking_code} / {formatBookingDateTime(row.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                          meta.badgeClassName
                        )}
                      >
                        {meta.label}
                      </span>
                      <span className="text-sm font-bold text-primary">
                        {formatRupiah(row.total_amount)}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
