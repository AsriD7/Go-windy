"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured, requireAdmin, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { FeedbackCategory, FeedbackStatus } from "@/types/database";

export interface FeedbackActionResult {
  ok: boolean;
  message?: string;
}

const VALID_CATEGORIES: FeedbackCategory[] = [
  "unit",
  "service",
  "app",
  "suggestion",
  "complaint",
];

const VALID_STATUSES: FeedbackStatus[] = ["new", "reviewed", "resolved"];

export async function submitFeedbackAction(
  formData: FormData
): Promise<FeedbackActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Layanan belum terkonfigurasi." };
  }

  const auth = await requireUser("/profile");
  const rawCategory = String(formData.get("category") ?? "complaint").trim();
  const category: FeedbackCategory = VALID_CATEGORIES.includes(
    rawCategory as FeedbackCategory
  )
    ? (rawCategory as FeedbackCategory)
    : "complaint";

  const rawRating = String(formData.get("rating") ?? "").trim();
  let rating: number | null = null;
  if (rawRating) {
    const parsed = Number(rawRating);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 5) {
      rating = parsed;
    }
  }

  const message = String(formData.get("message") ?? "").trim();
  if (message.length < 5) {
    return {
      ok: false,
      message: "Tuliskan pesan atau keluhan minimal 5 karakter.",
    };
  }
  if (message.length > 1500) {
    return {
      ok: false,
      message: "Pesan maksimal 1.500 karakter.",
    };
  }

  const bookingIdRaw = String(formData.get("bookingId") ?? "").trim();
  const supabase = await createClient();

  let validBookingId: string | null = null;
  if (bookingIdRaw) {
    const { data: booking } = await supabase
      .from("bookings")
      .select("id")
      .eq("id", bookingIdRaw)
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (booking) {
      validBookingId = booking.id;
    }
  }

  const { error } = await supabase.from("customer_feedbacks").insert({
    user_id: auth.user.id,
    booking_id: validBookingId,
    category,
    rating,
    message,
    status: "new",
  });

  if (error) {
    return {
      ok: false,
      message: "Gagal mengirim masukan. Silakan coba lagi.",
    };
  }

  revalidatePath("/profile");
  revalidatePath("/bookings");
  if (validBookingId) {
    revalidatePath(`/bookings/${validBookingId}`);
  }
  revalidatePath("/admin/feedback");

  return {
    ok: true,
    message: "Terima kasih! Masukan Anda telah terkirim ke tim Go.Windy.",
  };
}

export async function updateFeedbackStatusAction(
  formData: FormData
): Promise<FeedbackActionResult> {
  await requireAdmin();
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Layanan belum terkonfigurasi." };
  }

  const id = String(formData.get("id") ?? "").trim();
  const rawStatus = String(formData.get("status") ?? "").trim();
  const adminNote = String(formData.get("admin_note") ?? "").trim() || null;

  if (!id || !VALID_STATUSES.includes(rawStatus as FeedbackStatus)) {
    return { ok: false, message: "Data masukan tidak valid." };
  }

  const status = rawStatus as FeedbackStatus;
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { error } = await supabase
    .from("customer_feedbacks")
    .update({
      status,
      admin_note: adminNote,
      resolved_at: status === "resolved" ? nowIso : null,
      updated_at: nowIso,
    })
    .eq("id", id);

  if (error) {
    return { ok: false, message: "Gagal memperbarui status masukan." };
  }

  revalidatePath("/admin/feedback");
  revalidatePath("/profile");
  return { ok: true, message: "Status masukan berhasil diperbarui." };
}

export async function deleteFeedbackAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("customer_feedbacks").delete().eq("id", id);
  revalidatePath("/admin/feedback");
}
