import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  Booking,
  BookingItem,
  Payment,
  PaymentMethod,
} from "@/types/database";

export {
  BOOKING_STATUS_META,
  PAYMENT_STATUS_META,
  RENTAL_STATUS_META,
  type StatusMeta,
} from "@/lib/booking-status";

export interface BookingPaymentWithMethod extends Payment {
  payment_method: PaymentMethod | null;
  proof_signed_url: string | null;
}

export interface BookingWithDetails extends Booking {
  items: BookingItem[];
  payment: BookingPaymentWithMethod | null;
}

const PREVIEW_PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "preview-pm-bca",
    code: "BCA",
    name: "Transfer Bank BCA",
    type: "bank_transfer",
    account_number: "1234567890",
    account_holder: "PT Kayuh Mobilitas Nusantara",
    qris_image_url: null,
    instructions:
      "Transfer sesuai nominal total pesanan dan unggah tangkapan layar bukti transfer sebelum batas waktu hold habis.",
    is_active: true,
    sort_order: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "preview-pm-qris",
    code: "QRIS",
    name: "QRIS Kayuh",
    type: "qris",
    account_number: null,
    account_holder: "Kayuh Bike Rental",
    qris_image_url: null,
    instructions:
      "Scan kode QRIS melalui aplikasi e-wallet atau mobile banking, lalu unggah bukti pembayaran berhasil.",
    is_active: true,
    sort_order: 2,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export async function getActivePaymentMethods(): Promise<{
  methods: PaymentMethod[];
  isPreviewMode: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return {
      methods: PREVIEW_PAYMENT_METHODS,
      isPreviewMode: true,
    };
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("payment_methods")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  return {
    methods: data ?? [],
    isPreviewMode: false,
  };
}

export async function getCustomerBookings(
  userId: string
): Promise<BookingWithDetails[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  await supabase.rpc("expire_stale_holds");

  const { data: bookings } = await supabase
    .from("bookings")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (!bookings || bookings.length === 0) {
    return [];
  }

  const bookingIds = bookings.map((b) => b.id);

  const [itemsRes, paymentsRes, methodsRes] = await Promise.all([
    supabase
      .from("booking_items")
      .select("*")
      .in("booking_id", bookingIds)
      .order("unit_code", { ascending: true }),
    supabase
      .from("payments")
      .select("*")
      .in("booking_id", bookingIds)
      .order("created_at", { ascending: false }),
    supabase.from("payment_methods").select("*"),
  ]);

  const itemsByBooking = new Map<string, BookingItem[]>();
  (itemsRes.data ?? []).forEach((item) => {
    const list = itemsByBooking.get(item.booking_id) ?? [];
    list.push(item);
    itemsByBooking.set(item.booking_id, list);
  });

  const methodMap = new Map<string, PaymentMethod>(
    (methodsRes.data ?? []).map((method) => [method.id, method])
  );

  const latestPaymentByBooking = new Map<string, BookingPaymentWithMethod>();
  (paymentsRes.data ?? []).forEach((payment) => {
    if (!latestPaymentByBooking.has(payment.booking_id)) {
      latestPaymentByBooking.set(payment.booking_id, {
        ...payment,
        payment_method: methodMap.get(payment.payment_method_id) ?? null,
        proof_signed_url: null,
      });
    }
  });

  return bookings.map((booking) => ({
    ...booking,
    items: itemsByBooking.get(booking.id) ?? [],
    payment: latestPaymentByBooking.get(booking.id) ?? null,
  }));
}

export async function getCustomerBookingById(
  bookingId: string,
  userId: string
): Promise<BookingWithDetails | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  await supabase.rpc("expire_stale_holds");

  const { data: booking } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!booking) {
    return null;
  }

  const [itemsRes, paymentRes] = await Promise.all([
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
  ]);

  let paymentWithMethod: BookingPaymentWithMethod | null = null;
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
              .from("payment-proofs")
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
  };
}
