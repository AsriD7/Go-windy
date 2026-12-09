"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type {
  ActiveRentalApiResponse,
  ActiveRentalSummary,
} from "@/app/api/bookings/active-rental/route";
import { RentalCountdown } from "@/components/bookings/rental-countdown";

const POLL_INTERVAL_MS = 60_000;

function shouldSkipBanner(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register")
  );
}

export function ActiveRentalBanner() {
  const pathname = usePathname();
  const [rental, setRental] = useState<ActiveRentalSummary | null>(null);

  const fetchActiveRental = useCallback(async () => {
    try {
      const response = await fetch("/api/bookings/active-rental", {
        cache: "no-store",
      });
      if (!response.ok) return;
      const payload = (await response.json()) as ActiveRentalApiResponse;
      if (payload.ok) {
        setRental(payload.rental);
      }
    } catch {
      // Abaikan gangguan jaringan sementara agar tidak mengganggu navigasi.
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!active) return;
      if (shouldSkipBanner(window.location.pathname)) return;
      await fetchActiveRental();
    };

    void load();
    const intervalId = window.setInterval(() => {
      void load();
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void load();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchActiveRental]);

  if (!rental || shouldSkipBanner(pathname)) {
    return null;
  }

  // Pada halaman detail pesanan yang sama, tampilkan Hero RentalCountdown saja agar tidak ganda.
  if (pathname === `/bookings/${rental.id}`) {
    return null;
  }

  return (
    <div className="sticky top-0 z-50 shadow-xs">
      <RentalCountdown
        bookingId={rental.id}
        bookingCode={rental.bookingCode}
        bikeSummary={rental.bikeSummary}
        startTime={rental.startTime}
        endTime={rental.endTime}
        rentalStatus={rental.rentalStatus}
        variant="banner"
        enableToastAlerts
      />
    </div>
  );
}
