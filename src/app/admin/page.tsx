import Link from "next/link";
import {
  ArrowRight,
  Bike,
  CalendarCheck2,
  CircleDollarSign,
  Clock,
  Users,
} from "lucide-react";
import { getAdminBookings, getAdminDashboardStats } from "@/lib/admin";
import { formatRupiah } from "@/lib/format";
import { formatBookingDateTime } from "@/lib/booking-status";
import { BOOKING_STATUS_META } from "@/lib/booking-status";
import { cn } from "@/lib/utils";

export const metadata = { title: "Ringkasan Admin" };

export default async function AdminDashboardPage() {
  const [stats, recent] = await Promise.all([
    getAdminDashboardStats(),
    getAdminBookings(),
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
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-border bg-card p-4 shadow-xs"
            >
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl",
                  card.bg,
                  card.tone
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-3 text-xs text-muted-foreground">{card.label}</p>
              <p className="mt-0.5 font-display text-xl font-bold tracking-tight text-foreground">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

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
