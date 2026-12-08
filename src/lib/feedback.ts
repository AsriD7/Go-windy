import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  CustomerFeedback,
  FeedbackCategory,
  FeedbackStatus,
} from "@/types/database";
import type {
  AdminFeedbackRow,
  CustomerFeedbackRow,
} from "@/lib/feedback-meta";

export {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CATEGORY_MAP,
  FEEDBACK_STATUS_META,
} from "@/lib/feedback-meta";
export type {
  AdminFeedbackRow,
  CustomerFeedbackRow,
  FeedbackCategoryMeta,
} from "@/lib/feedback-meta";

export async function getCustomerFeedbacks(
  userId: string
): Promise<CustomerFeedbackRow[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("customer_feedbacks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (!rows || rows.length === 0) return [];

  const bookingIds = Array.from(
    new Set(rows.map((r) => r.booking_id).filter((id): id is string => Boolean(id)))
  );

  const bookingMap = new Map<string, string>();
  if (bookingIds.length > 0) {
    const { data: bookings } = await supabase
      .from("bookings")
      .select("id, booking_code")
      .in("id", bookingIds);
    (bookings ?? []).forEach((b) => bookingMap.set(b.id, b.booking_code));
  }

  return rows.map((row) => ({
    ...row,
    booking_code: row.booking_id ? bookingMap.get(row.booking_id) ?? null : null,
  }));
}

export async function getBookingFeedback(
  bookingId: string,
  userId: string
): Promise<CustomerFeedback | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("customer_feedbacks")
    .select("*")
    .eq("booking_id", bookingId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data ?? null;
}

export async function getAdminFeedbacks(filter?: {
  status?: FeedbackStatus | "all";
  category?: FeedbackCategory | "all";
}): Promise<AdminFeedbackRow[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  let query = supabase
    .from("customer_feedbacks")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (filter?.status && filter.status !== "all") {
    query = query.eq("status", filter.status);
  }
  if (filter?.category && filter.category !== "all") {
    query = query.eq("category", filter.category);
  }

  const { data: rows } = await query;
  if (!rows || rows.length === 0) return [];

  const userIds = Array.from(
    new Set(rows.map((r) => r.user_id).filter((id): id is string => Boolean(id)))
  );
  const bookingIds = Array.from(
    new Set(rows.map((r) => r.booking_id).filter((id): id is string => Boolean(id)))
  );

  const [profilesRes, bookingsRes] = await Promise.all([
    userIds.length > 0
      ? supabase.from("profiles").select("id, full_name, phone").in("id", userIds)
      : Promise.resolve({ data: [] }),
    bookingIds.length > 0
      ? supabase.from("bookings").select("id, booking_code").in("id", bookingIds)
      : Promise.resolve({ data: [] }),
  ]);

  const profileMap = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p])
  );
  const bookingMap = new Map(
    (bookingsRes.data ?? []).map((b) => [b.id, b.booking_code])
  );

  return rows.map((row) => {
    const profile = row.user_id ? profileMap.get(row.user_id) : undefined;
    return {
      ...row,
      customer_name: profile?.full_name || "Pelanggan",
      customer_phone: profile?.phone ?? null,
      booking_code: row.booking_id ? bookingMap.get(row.booking_id) ?? null : null,
    };
  });
}

export async function getUnreadFeedbackCount(): Promise<number> {
  if (!isSupabaseConfigured()) return 0;
  const supabase = await createClient();
  const { count } = await supabase
    .from("customer_feedbacks")
    .select("id", { count: "exact", head: true })
    .eq("status", "new");
  return count ?? 0;
}
