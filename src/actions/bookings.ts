"use server";

import { getOptionalAuth } from "@/lib/auth";
import { getCustomerBookingById, type BookingWithDetails } from "@/lib/bookings";
import { getRentalRules } from "@/lib/catalog";

export interface BookingDetailPayload {
  booking: BookingWithDetails;
  cancelWindowMinutes: number;
  rentalPolicy: string;
  refundPolicy: string;
  adminWhatsapp: string | null;
}

export async function getBookingDetailAction(
  bookingId: string
): Promise<BookingDetailPayload | null> {
  if (!bookingId) return null;

  const auth = await getOptionalAuth();
  if (!auth) return null;

  const [booking, rulesResult] = await Promise.all([
    getCustomerBookingById(bookingId, auth.user.id),
    getRentalRules(),
  ]);

  if (!booking) return null;

  return {
    booking,
    cancelWindowMinutes: rulesResult.rules.cancel_window_minutes,
    rentalPolicy: rulesResult.rules.rental_policy,
    refundPolicy: rulesResult.rules.refund_policy,
    adminWhatsapp: rulesResult.rules.admin_whatsapp,
  };
}
