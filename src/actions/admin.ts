"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ALLOWED_RENTAL_TRANSITIONS } from "@/lib/booking-status";
import { slugifyLocationName } from "@/lib/locations";
import { createClient } from "@/lib/supabase/server";
import type { RentalStatus } from "@/types/database";

export interface AdminActionResult {
  ok: boolean;
  message?: string;
}

function revalidateAdmin() {
  revalidatePath("/admin", "layout");
}

// --- Verifikasi / tolak pembayaran -----------------------------------------
export async function verifyPaymentAction(formData: FormData): Promise<void> {
  const auth = await requireAdmin();
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!bookingId) return;

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { data: booking } = await supabase
    .from("bookings")
    .select("id")
    .eq("id", bookingId)
    .maybeSingle();
  if (!booking) return;

  await supabase
    .from("payments")
    .update({
      status: "verified",
      verified_by: auth.user.id,
      verified_at: nowIso,
      rejection_reason: null,
      updated_at: nowIso,
    })
    .eq("booking_id", bookingId);

  await supabase
    .from("bookings")
    .update({
      booking_status: "confirmed",
      payment_status: "verified",
      updated_at: nowIso,
    })
    .eq("id", bookingId);

  revalidateAdmin();
}

export async function rejectPaymentAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const bookingId = String(formData.get("bookingId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!bookingId) return;

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  await supabase
    .from("payments")
    .update({
      status: "rejected",
      rejection_reason: reason || "Bukti pembayaran tidak valid.",
      updated_at: nowIso,
    })
    .eq("booking_id", bookingId);

  await supabase
    .from("bookings")
    .update({
      booking_status: "rejected",
      payment_status: "rejected",
      updated_at: nowIso,
    })
    .eq("id", bookingId);

  revalidateAdmin();
}

const VALID_RENTAL_STATUSES: RentalStatus[] = [
  "not_picked_up",
  "rented",
  "awaiting_return",
  "completed",
  "overdue",
];

// --- Status penyewaan -------------------------------------------------------
export async function updateRentalStatusAction(
  formData: FormData
): Promise<AdminActionResult> {
  await requireAdmin();
  const bookingId = String(formData.get("bookingId") ?? "").trim();
  const nextStatus = String(formData.get("rentalStatus") ?? "").trim() as RentalStatus;

  if (!bookingId || !VALID_RENTAL_STATUSES.includes(nextStatus)) {
    return { ok: false, message: "Data status penyewaan tidak valid." };
  }

  const supabase = await createClient();
  const { data: booking, error: fetchError } = await supabase
    .from("bookings")
    .select("id, booking_status, rental_status, picked_up_at, returned_at")
    .eq("id", bookingId)
    .maybeSingle();

  if (fetchError || !booking) {
    return { ok: false, message: "Data booking tidak ditemukan." };
  }

  if (booking.booking_status !== "confirmed") {
    return {
      ok: false,
      message: "Status penyewaan hanya dapat diubah untuk booking terkonfirmasi.",
    };
  }

  const currentStatus = booking.rental_status as RentalStatus;
  if (currentStatus === nextStatus) {
    return { ok: true, message: "Status penyewaan sudah sesuai." };
  }

  const allowedNext = ALLOWED_RENTAL_TRANSITIONS[currentStatus] ?? [];
  if (!allowedNext.includes(nextStatus)) {
    return {
      ok: false,
      message: "Perubahan status penyewaan tersebut tidak diizinkan dari status saat ini.",
    };
  }

  const nowIso = new Date().toISOString();
  const patch: {
    rental_status: RentalStatus;
    updated_at: string;
    picked_up_at?: string | null;
    returned_at?: string | null;
  } = {
    rental_status: nextStatus,
    updated_at: nowIso,
  };

  if (nextStatus === "not_picked_up") {
    patch.picked_up_at = null;
    patch.returned_at = null;
  } else if (nextStatus === "completed") {
    if (!booking.picked_up_at) patch.picked_up_at = nowIso;
    patch.returned_at = nowIso;
  } else {
    // rented, awaiting_return, overdue
    if (!booking.picked_up_at) patch.picked_up_at = nowIso;
    if (booking.returned_at) patch.returned_at = null;
  }

  const { error: updateError } = await supabase
    .from("bookings")
    .update(patch)
    .eq("id", bookingId);

  if (updateError) {
    return { ok: false, message: "Gagal memperbarui status penyewaan." };
  }

  revalidateAdmin();
  revalidatePath("/bookings");
  revalidatePath(`/bookings/${bookingId}`);
  return { ok: true, message: "Status penyewaan berhasil diperbarui." };
}

// --- Inventaris: kategori ---------------------------------------------------
export async function saveCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const payload = {
    name: String(formData.get("name") ?? "").trim(),
    slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
    code: String(formData.get("code") ?? "").trim().toUpperCase(),
    description: String(formData.get("description") ?? "").trim() || null,
    sort_order: Number(formData.get("sort_order") ?? 0),
    is_active: formData.get("is_active") === "on",
  };
  if (!payload.name || !payload.slug || !payload.code) return;

  if (id) {
    await supabase.from("categories").update(payload).eq("id", id);
  } else {
    await supabase.from("categories").insert(payload);
  }
  revalidateAdmin();
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("categories").delete().eq("id", id);
  revalidateAdmin();
}

// --- Inventaris: sepeda -----------------------------------------------------
export async function saveBikeAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const specs: Record<string, string> = {};
  for (const key of ["frame", "gear", "brake", "wheel", "motor", "battery", "suspension", "weight"]) {
    const value = String(formData.get(`spec_${key}`) ?? "").trim();
    if (value) specs[key] = value;
  }
  const payload = {
    category_id: String(formData.get("category_id") ?? ""),
    name: String(formData.get("name") ?? "").trim(),
    slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
    description: String(formData.get("description") ?? "").trim() || null,
    specs,
    hourly_rate: Number(formData.get("hourly_rate") ?? 0),
    stock: Math.max(0, Number(formData.get("stock") ?? 1)),
    image_url: String(formData.get("image_url") ?? "").trim() || null,
    is_active: formData.get("is_active") === "on",
  };
  if (!payload.category_id || !payload.name || !payload.slug) return;

  if (id) {
    await supabase.from("bikes").update(payload).eq("id", id);
  } else {
    await supabase.from("bikes").insert(payload);
  }
  revalidateAdmin();
}

export async function deleteBikeAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("bikes").delete().eq("id", id);
  revalidateAdmin();
}

// --- Pengaturan global ------------------------------------------------------
export async function updateSettingsAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const payload = {
    buffer_minutes: Number(formData.get("buffer_minutes") ?? 30),
    hold_minutes: Number(formData.get("hold_minutes") ?? 10),
    cancel_window_minutes: Number(formData.get("cancel_window_minutes") ?? 60),
    min_rental_hours: Number(formData.get("min_rental_hours") ?? 1),
    max_rental_hours: Number(formData.get("max_rental_hours") ?? 12),
    open_time: String(formData.get("open_time") ?? "07:00"),
    close_time: String(formData.get("close_time") ?? "19:00"),
    rental_policy: String(formData.get("rental_policy") ?? "").trim(),
    refund_policy: String(formData.get("refund_policy") ?? "").trim(),
    admin_whatsapp:
      String(formData.get("admin_whatsapp") ?? "").trim() || null,
    admin_phone: String(formData.get("admin_phone") ?? "").trim() || null,
    updated_at: new Date().toISOString(),
  };

  await supabase.from("settings").update(payload).eq("id", 1);
  revalidateAdmin();
  revalidatePath("/", "layout");
}

// --- Lokasi & Hub -----------------------------------------------------------
function parseOptionalCoord(raw: FormDataEntryValue | null): number | null {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function saveLocationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  if (!name || !address) return;

  const rawSlug = String(formData.get("slug") ?? "").trim();
  const slug = slugifyLocationName(rawSlug || name);
  if (!slug) return;

  const payload = {
    name,
    slug,
    area: String(formData.get("area") ?? "").trim() || null,
    address,
    landmark: String(formData.get("landmark") ?? "").trim() || null,
    operating_hours:
      String(formData.get("operating_hours") ?? "").trim() ||
      "07:00 - 19:00 WITA",
    maps_url: String(formData.get("maps_url") ?? "").trim() || null,
    latitude: parseOptionalCoord(formData.get("latitude")),
    longitude: parseOptionalCoord(formData.get("longitude")),
    is_open: formData.get("is_open") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
    updated_at: new Date().toISOString(),
  };

  if (id) {
    await supabase.from("locations").update(payload).eq("id", id);
  } else {
    await supabase.from("locations").insert(payload);
  }

  revalidateAdmin();
  revalidatePath("/");
  revalidatePath("/katalog");
}

export async function toggleLocationStatusAction(
  formData: FormData
): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "").trim();
  const nextOpen = String(formData.get("next_is_open") ?? "") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from("locations")
    .update({ is_open: nextOpen, updated_at: new Date().toISOString() })
    .eq("id", id);

  revalidateAdmin();
  revalidatePath("/");
  revalidatePath("/katalog");
}

export async function deleteLocationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("locations").delete().eq("id", id);

  revalidateAdmin();
  revalidatePath("/");
  revalidatePath("/katalog");
}

// --- Metode pembayaran ------------------------------------------------------
export async function savePaymentMethodAction(
  formData: FormData
): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const payload = {
    code: String(formData.get("code") ?? "").trim().toUpperCase(),
    name: String(formData.get("name") ?? "").trim(),
    type: String(formData.get("type") ?? "bank_transfer") as
      | "bank_transfer"
      | "qris",
    account_number: String(formData.get("account_number") ?? "").trim() || null,
    account_holder: String(formData.get("account_holder") ?? "").trim() || null,
    qris_image_url:
      String(formData.get("qris_image_url") ?? "").trim() || null,
    instructions: String(formData.get("instructions") ?? "").trim() || null,
    is_active: formData.get("is_active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  };
  if (!payload.code || !payload.name) return;

  if (id) {
    await supabase.from("payment_methods").update(payload).eq("id", id);
  } else {
    await supabase.from("payment_methods").insert(payload);
  }
  revalidateAdmin();
}

export async function deletePaymentMethodAction(
  formData: FormData
): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("payment_methods").delete().eq("id", id);
  revalidateAdmin();
}
