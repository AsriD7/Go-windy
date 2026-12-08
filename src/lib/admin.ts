import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { BookingWithDetails } from "@/lib/bookings";
import type {
  Bike,
  Booking,
  BookingStatus,
  Category,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Profile,
  RentalStatus,
  Settings,
} from "@/types/database";

export interface AdminBookingRow extends Booking {
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  item_count: number;
  unit_codes: string[];
  payment: Payment | null;
}

export interface AdminDashboardStats {
  totalBookings: number;
  pendingVerification: number;
  confirmedToday: number;
  revenueVerified: number;
  activeRentals: number;
  overdueRentals: number;
  totalCustomers: number;
  totalUnits: number;
  availableUnits: number;
}

export interface AdminCustomerRow extends Profile {
  bookingCount: number;
  totalSpent: number;
  lastBookingAt: string | null;
}

const PAYMENT_PROOF_BUCKET = "payment-proofs";

/**
 * Sinkronkan otomatis penyewaan aktif yang sudah melewati end_time menjadi overdue.
 */
async function syncOverdueRentals(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<void> {
  const nowIso = new Date().toISOString();
  await supabase
    .from("bookings")
    .update({ rental_status: "overdue", updated_at: nowIso })
    .eq("booking_status", "confirmed")
    .in("rental_status", ["rented", "awaiting_return"])
    .lt("end_time", nowIso);
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  if (!isSupabaseConfigured()) {
    return {
      totalBookings: 0,
      pendingVerification: 0,
      confirmedToday: 0,
      revenueVerified: 0,
      activeRentals: 0,
      overdueRentals: 0,
      totalCustomers: 0,
      totalUnits: 0,
      availableUnits: 0,
    };
  }

  const supabase = await createClient();
  await syncOverdueRentals(supabase);
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [bookingsRes, bikesRes, profilesRes, paymentsRes] = await Promise.all([
    supabase.from("bookings").select("booking_status, rental_status, end_time, created_at"),
    supabase.from("bikes").select("stock, is_active"),
    supabase.from("profiles").select("id, role"),
    supabase.from("payments").select("amount, status"),
  ]);

  const bookings = bookingsRes.data ?? [];
  const bikes = bikesRes.data ?? [];
  const profiles = profilesRes.data ?? [];
  const payments = paymentsRes.data ?? [];
  const nowMs = Date.now();

  const pendingVerification = bookings.filter(
    (b) => b.booking_status === "pending_verification"
  ).length;
  const confirmedToday = bookings.filter(
    (b) =>
      b.booking_status === "confirmed" &&
      new Date(b.created_at).getTime() >= startOfDay.getTime()
  ).length;
  const activeRentals = bookings.filter(
    (b) =>
      b.booking_status === "confirmed" &&
      (b.rental_status === "rented" ||
        b.rental_status === "awaiting_return" ||
        b.rental_status === "overdue")
  ).length;
  const overdueRentals = bookings.filter(
    (b) =>
      b.booking_status === "confirmed" &&
      (b.rental_status === "overdue" ||
        ((b.rental_status === "rented" || b.rental_status === "awaiting_return") &&
          new Date(b.end_time).getTime() < nowMs))
  ).length;
  const revenueVerified = payments
    .filter((p) => p.status === "verified")
    .reduce((sum, p) => sum + p.amount, 0);

  return {
    totalBookings: bookings.length,
    pendingVerification,
    confirmedToday,
    revenueVerified,
    activeRentals,
    overdueRentals,
    totalCustomers: profiles.filter((p) => p.role === "customer").length,
    totalUnits: bikes.reduce((sum, b) => sum + b.stock, 0),
    availableUnits: bikes
      .filter((b) => b.is_active)
      .reduce((sum, b) => sum + b.stock, 0),
  };
}

export interface AdminBookingFilter {
  status?: BookingStatus | "all";
  rentalStatus?: RentalStatus | "all";
  paymentStatus?: PaymentStatus | "all";
  search?: string;
}

export async function getAdminBookings(
  filter: AdminBookingFilter = {}
): Promise<AdminBookingRow[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  await Promise.all([
    supabase.rpc("expire_stale_holds"),
    syncOverdueRentals(supabase),
  ]);

  let query = supabase
    .from("bookings")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (filter.status && filter.status !== "all") {
    query = query.eq("booking_status", filter.status);
  }
  if (filter.rentalStatus && filter.rentalStatus !== "all") {
    query = query.eq("rental_status", filter.rentalStatus);
  }
  if (filter.paymentStatus && filter.paymentStatus !== "all") {
    query = query.eq("payment_status", filter.paymentStatus);
  }

  const { data: bookings } = await query;
  if (!bookings || bookings.length === 0) return [];

  const bookingIds = bookings.map((b) => b.id);
  const userIds = Array.from(new Set(bookings.map((b) => b.user_id)));

  const [itemsRes, paymentsRes, profilesRes] = await Promise.all([
    supabase
      .from("booking_items")
      .select("booking_id, unit_code, bike_name, quantity")
      .in("booking_id", bookingIds),
    supabase
      .from("payments")
      .select("*")
      .in("booking_id", bookingIds)
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, full_name, phone")
      .in("id", userIds.length > 0 ? userIds : ["00000000-0000-0000-0000-000000000000"]),
  ]);

  const itemsByBooking = new Map<string, string[]>();
  (itemsRes.data ?? []).forEach((item) => {
    const list = itemsByBooking.get(item.booking_id) ?? [];
    const label = item.unit_code ?? item.bike_name;
    list.push(item.quantity > 1 ? `${label} x${item.quantity}` : label);
    itemsByBooking.set(item.booking_id, list);
  });

  const latestPayment = new Map<string, Payment>();
  (paymentsRes.data ?? []).forEach((payment) => {
    if (!latestPayment.has(payment.booking_id)) {
      latestPayment.set(payment.booking_id, payment);
    }
  });

  const profileMap = new Map<string, Profile>(
    (profilesRes.data ?? []).map((p) => [p.id, p as Profile])
  );

  // Email diambil dari auth admin tidak tersedia; tampilkan nama saja.
  const search = filter.search?.trim().toLowerCase() ?? "";

  return bookings
    .map((booking) => {
      const profile = profileMap.get(booking.user_id);
      const unitCodes = itemsByBooking.get(booking.id) ?? [];
      return {
        ...booking,
        customer_name: profile?.full_name || "Pelanggan",
        customer_email: null,
        customer_phone: profile?.phone ?? null,
        item_count: unitCodes.length,
        unit_codes: unitCodes,
        payment: latestPayment.get(booking.id) ?? null,
      };
    })
    .filter((row) => {
      if (!search) return true;
      const haystack = [
        row.booking_code,
        row.customer_name,
        row.customer_phone ?? "",
        ...row.unit_codes,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(search);
    });
}

export interface AdminBookingDetail extends BookingWithDetails {
  customer: Profile | null;
}

export async function getAdminBookingById(
  bookingId: string
): Promise<AdminBookingDetail | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  await Promise.all([
    supabase.rpc("expire_stale_holds"),
    syncOverdueRentals(supabase),
  ]);

  const { data: booking } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) return null;

  const [itemsRes, paymentRes, profileRes] = await Promise.all([
    supabase
      .from("booking_items")
      .select("*")
      .eq("booking_id", booking.id)
      .order("unit_code", { ascending: true }),
    supabase
      .from("payments")
      .select("*")
      .eq("booking_id", booking.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("profiles").select("*").eq("id", booking.user_id).maybeSingle(),
  ]);

  let paymentWithMethod = null;
  if (paymentRes.data) {
    const [methodRes, signedRes] = await Promise.all([
      supabase
        .from("payment_methods")
        .select("*")
        .eq("id", paymentRes.data.payment_method_id)
        .maybeSingle(),
      paymentRes.data.proof_url
        ? paymentRes.data.proof_url.startsWith("http")
          ? Promise.resolve({ data: { signedUrl: paymentRes.data.proof_url } })
          : supabase.storage
              .from(PAYMENT_PROOF_BUCKET)
              .createSignedUrl(paymentRes.data.proof_url, 3600)
        : Promise.resolve({ data: null }),
    ]);

    paymentWithMethod = {
      ...paymentRes.data,
      payment_method: methodRes.data ?? null,
      proof_signed_url: signedRes.data?.signedUrl ?? null,
    };
  }

  return {
    ...booking,
    items: itemsRes.data ?? [],
    payment: paymentWithMethod,
    customer: (profileRes.data as Profile) ?? null,
  };
}

export async function getAdminCustomers(): Promise<AdminCustomerRow[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const [profilesRes, bookingsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("role", "customer").order("created_at", { ascending: false }),
    supabase.from("bookings").select("user_id, total_amount, booking_status, created_at"),
  ]);

  const stats = new Map<string, { count: number; spent: number; last: string | null }>();
  (bookingsRes.data ?? []).forEach((booking) => {
    const current = stats.get(booking.user_id) ?? { count: 0, spent: 0, last: null };
    current.count += 1;
    if (booking.booking_status === "confirmed") {
      current.spent += booking.total_amount;
    }
    if (!current.last || new Date(booking.created_at) > new Date(current.last)) {
      current.last = booking.created_at;
    }
    stats.set(booking.user_id, current);
  });

  return (profilesRes.data ?? []).map((profile) => {
    const s = stats.get(profile.id);
    return {
      ...profile,
      bookingCount: s?.count ?? 0,
      totalSpent: s?.spent ?? 0,
      lastBookingAt: s?.last ?? null,
    };
  });
}

export interface AdminInventoryData {
  categories: Category[];
  bikes: (Bike & { category_name: string })[];
}

export async function getAdminInventory(): Promise<AdminInventoryData> {
  if (!isSupabaseConfigured()) {
    return { categories: [], bikes: [] };
  }

  const supabase = await createClient();
  const [categoriesRes, bikesRes] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.from("bikes").select("*").order("name", { ascending: true }),
  ]);

  const categories = categoriesRes.data ?? [];
  const bikes = bikesRes.data ?? [];
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  return {
    categories,
    bikes: bikes.map((bike) => ({
      ...bike,
      category_name: categoryMap.get(bike.category_id) ?? "-",
    })),
  };
}

export async function getAdminSettings(): Promise<{
  settings: Settings | null;
  paymentMethods: PaymentMethod[];
}> {
  if (!isSupabaseConfigured()) {
    return { settings: null, paymentMethods: [] };
  }

  const supabase = await createClient();
  const [settingsRes, methodsRes] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("payment_methods").select("*").order("sort_order", { ascending: true }),
  ]);

  return {
    settings: settingsRes.data ?? null,
    paymentMethods: methodsRes.data ?? [],
  };
}

export interface AdminReportRow {
  bookingCode: string;
  date: string;
  customerName: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  amount: number;
  method: string;
}

export async function getAdminReport(
  fromDate: string,
  toDate: string
): Promise<AdminReportRow[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const fromIso = new Date(`${fromDate}T00:00:00`).toISOString();
  const toIso = new Date(`${toDate}T23:59:59`).toISOString();

  const { data: bookings } = await supabase
    .from("bookings")
    .select("*")
    .gte("created_at", fromIso)
    .lte("created_at", toIso)
    .order("created_at", { ascending: false });

  if (!bookings || bookings.length === 0) return [];

  const bookingIds = bookings.map((b) => b.id);
  const userIds = Array.from(new Set(bookings.map((b) => b.user_id)));

  const [paymentsRes, profilesRes, methodsRes] = await Promise.all([
    supabase.from("payments").select("*").in("booking_id", bookingIds),
    supabase.from("profiles").select("id, full_name").in("id", userIds),
    supabase.from("payment_methods").select("id, name"),
  ]);

  const paymentMap = new Map<string, Payment>();
  (paymentsRes.data ?? []).forEach((p) => {
    if (!paymentMap.has(p.booking_id)) paymentMap.set(p.booking_id, p);
  });
  const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p.full_name]));
  const methodMap = new Map((methodsRes.data ?? []).map((m) => [m.id, m.name]));

  return bookings.map((booking) => {
    const payment = paymentMap.get(booking.id);
    return {
      bookingCode: booking.booking_code,
      date: booking.created_at,
      customerName: profileMap.get(booking.user_id) ?? "Pelanggan",
      status: booking.booking_status,
      paymentStatus: booking.payment_status,
      amount: booking.total_amount,
      method: payment ? methodMap.get(payment.payment_method_id) ?? "-" : "-",
    };
  });
}
