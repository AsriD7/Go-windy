"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bike, ReceiptText } from "lucide-react";
import { useBookingSheet } from "@/components/bookings/booking-detail-sheet";
import { HoldCountdown } from "@/components/bookings/hold-countdown";
import { RentalCountdown } from "@/components/bookings/rental-countdown";
import {
  BOOKING_STATUS_META,
  RENTAL_STATUS_META,
  formatBookingDate,
  formatBookingTimeRange,
  isActiveRentalStatus,
} from "@/lib/booking-status";
import type { BookingWithDetails } from "@/lib/bookings";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

type FilterTab = "active" | "history";

interface BookingListClientProps {
  bookings: BookingWithDetails[];
}

function isActive(booking: BookingWithDetails): boolean {
  if (booking.booking_status === "confirmed") {
    return booking.rental_status !== "completed";
  }
  return (
    booking.booking_status === "pending_payment" ||
    booking.booking_status === "pending_verification"
  );
}

export function BookingListClient({ bookings }: BookingListClientProps) {
  const router = useRouter();
  const { openBookingSheet } = useBookingSheet();
  const [activeTab, setActiveTab] = useState<FilterTab>("active");

  function handleBookingClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    booking: BookingWithDetails
  ) {
    // Mobile only: open bottom sheet instead of navigating.
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches
    ) {
      e.preventDefault();
      openBookingSheet(booking.id, booking.booking_code);
    }
  }

  const { activeCount, historyCount } = useMemo(() => {
    let active = 0;
    for (const booking of bookings) {
      if (isActive(booking)) active += 1;
    }
    return { activeCount: active, historyCount: bookings.length - active };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) =>
      activeTab === "active" ? isActive(booking) : !isActive(booking)
    );
  }, [bookings, activeTab]);

  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <ReceiptText className="h-7 w-7" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">
          Belum ada pesanan
        </h2>
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          Pilih sepeda di katalog, atur jadwal, lalu selesaikan pemesanan.
        </p>
        <Link
          href="/katalog"
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Bike className="h-4 w-4" />
          Jelajahi Katalog
        </Link>
      </div>
    );
  }

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: "active", label: "Aktif", count: activeCount },
    { key: "history", label: "Riwayat", count: historyCount },
  ];

  return (
    <div className="space-y-4">
      {/* Segmented tabs */}
      <div className="flex rounded-2xl border border-border bg-secondary/60 p-1">
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors",
                isSelected
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </div>

      {filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">
            {activeTab === "active"
              ? "Tidak ada pesanan aktif."
              : "Belum ada riwayat pesanan."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((booking) => {
            const bookingMeta = BOOKING_STATUS_META[booking.booking_status];
            const rentalMeta = RENTAL_STATUS_META[booking.rental_status];
            const isPendingPayment =
              booking.booking_status === "pending_payment";
            const isActiveRental =
              booking.booking_status === "confirmed" &&
              isActiveRentalStatus(booking.rental_status);
            const bikeNames = booking.items
              .slice(0, 2)
              .map((item) => item.bike_name)
              .join(" + ");

            return (
              <Link
                key={booking.id}
                href={`/bookings/${booking.id}`}
                onClick={(e) => handleBookingClick(e, booking)}
                className="group block rounded-2xl border border-border bg-card p-4 shadow-xs transition-all hover:border-primary/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    {booking.booking_code}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                      bookingMeta.badgeClassName
                    )}
                  >
                    {bookingMeta.label}
                  </span>
                </div>

                <h3 className="mt-1.5 font-display text-base font-semibold tracking-tight text-foreground">
                  {bikeNames}
                  {booking.items.length > 2
                    ? ` +${booking.items.length - 2}`
                    : ""}
                </h3>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatBookingDate(booking.start_time)} /{" "}
                  {formatBookingTimeRange(booking.start_time, booking.end_time)}
                </p>

                {/* Baris status */}
                <div className="mt-3 space-y-1 rounded-xl bg-secondary/50 px-3 py-2 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Booking</span>
                    <span className="font-medium text-foreground">
                      {bookingMeta.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Penyewaan</span>
                    <span className="font-medium text-foreground">
                      {rentalMeta.label}
                    </span>
                  </div>
                </div>

                {isPendingPayment && booking.hold_expires_at && (
                  <div className="mt-2">
                    <HoldCountdown
                      expiresAt={booking.hold_expires_at}
                      compact
                      onExpired={() => router.refresh()}
                    />
                  </div>
                )}

                {isActiveRental && (
                  <div className="mt-2">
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
                )}

                <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                  <span className="font-display text-base font-bold text-primary">
                    {formatRupiah(booking.total_amount)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground transition-transform group-hover:translate-x-0.5">
                    Lihat detail
                    <ArrowRight className="h-3.5 w-3.5" />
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
