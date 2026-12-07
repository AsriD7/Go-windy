import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { RentalStatus } from "@/types/database";

export interface ActiveRentalSummary {
  id: string;
  bookingCode: string;
  startTime: string;
  endTime: string;
  rentalStatus: RentalStatus;
  bikeSummary: string;
}

export interface ActiveRentalApiResponse {
  ok: true;
  rental: ActiveRentalSummary | null;
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    const payload: ActiveRentalApiResponse = { ok: true, rental: null };
    return NextResponse.json(payload);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const payload: ActiveRentalApiResponse = { ok: true, rental: null };
    return NextResponse.json(payload);
  }

  const { data: booking, error } = await supabase
    .from("bookings")
    .select("id, booking_code, start_time, end_time, rental_status")
    .eq("user_id", user.id)
    .eq("booking_status", "confirmed")
    .in("rental_status", ["overdue", "awaiting_return", "rented"])
    .order("end_time", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !booking) {
    const payload: ActiveRentalApiResponse = { ok: true, rental: null };
    return NextResponse.json(payload);
  }

  const { data: items } = await supabase
    .from("booking_items")
    .select("bike_name")
    .eq("booking_id", booking.id)
    .order("created_at", { ascending: true });

  const bikeNames = (items ?? []).map((item) => item.bike_name).filter(Boolean);
  const bikeSummary =
    bikeNames.length === 0
      ? ""
      : bikeNames.length <= 2
        ? bikeNames.join(" + ")
        : `${bikeNames.slice(0, 2).join(" + ")} +${bikeNames.length - 2}`;

  const payload: ActiveRentalApiResponse = {
    ok: true,
    rental: {
      id: booking.id,
      bookingCode: booking.booking_code,
      startTime: booking.start_time,
      endTime: booking.end_time,
      rentalStatus: booking.rental_status,
      bikeSummary,
    },
  };

  return NextResponse.json(payload, {
    headers: { "Cache-Control": "no-store" },
  });
}
