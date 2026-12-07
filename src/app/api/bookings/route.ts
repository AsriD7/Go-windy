import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const createBookingSchema = z.object({
  bikeIds: z
    .array(z.string().uuid("ID sepeda tidak valid."))
    .min(1, "Pilih minimal 1 sepeda.")
    .max(20, "Maksimal 20 sepeda dalam satu transaksi."),
  startTime: z
    .string()
    .datetime({ offset: true, message: "Format waktu mulai tidak valid." }),
  endTime: z
    .string()
    .datetime({ offset: true, message: "Format waktu selesai tidak valid." }),
  paymentMethodId: z.string().uuid("Pilih metode pembayaran yang valid."),
  notes: z
    .string()
    .trim()
    .max(500, "Catatan maksimal 500 karakter.")
    .optional()
    .nullable(),
});

interface RpcBookingSuccess {
  ok: true;
  booking_id: string;
  booking_code: string;
  hold_expires_at: string;
  total_amount: number;
}

interface RpcBookingError {
  ok: false;
  error?: string;
  message?: string;
  conflicts?: { bike_id: string; remaining: number; requested: number }[];
}

type RpcBookingResult = RpcBookingSuccess | RpcBookingError;

export interface CreateBookingApiResponse {
  ok: true;
  bookingId: string;
  bookingCode: string;
  holdExpiresAt: string;
  totalAmount: number;
}

function isRpcBookingResult(value: unknown): value is RpcBookingResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return typeof (value as Record<string, unknown>).ok === "boolean";
}

function isMissingRpcError(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "PGRST202" ||
    Boolean(
      error.message?.includes(
        "Could not find the function public.create_booking_simple"
      )
    )
  );
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: "SERVICE_UNAVAILABLE",
        message:
          "Konfigurasi Supabase belum diatur di .env.local sehingga booking tidak dapat dibuat.",
      },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON", message: "Format payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = createBookingSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Data checkout tidak valid.",
      },
      { status: 400 }
    );
  }

  const startDate = new Date(parsed.data.startTime);
  const endDate = new Date(parsed.data.endTime);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return NextResponse.json(
      { ok: false, error: "INVALID_SCHEDULE", message: "Tanggal atau jam sewa tidak valid." },
      { status: 400 }
    );
  }
  if (endDate.getTime() <= startDate.getTime()) {
    return NextResponse.json(
      { ok: false, error: "INVALID_SCHEDULE", message: "Waktu selesai harus lebih akhir dari waktu mulai." },
      { status: 400 }
    );
  }
  if (startDate.getTime() < Date.now() - 2 * 60 * 1000) {
    return NextResponse.json(
      { ok: false, error: "PAST_SCHEDULE", message: "Waktu mulai sewa sudah terlewat." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { ok: false, error: "UNAUTHORIZED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  const uniqueBikeIds = Array.from(new Set(parsed.data.bikeIds));
  const normalizedNotes = parsed.data.notes?.trim() || null;
  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();

  let rpcResult = await supabase.rpc("create_booking_simple", {
    p_bike_ids: uniqueBikeIds,
    p_start_time: startIso,
    p_end_time: endIso,
    p_payment_method_id: parsed.data.paymentMethodId,
    p_notes: normalizedNotes,
  });

  if (rpcResult.error && isMissingRpcError(rpcResult.error)) {
    rpcResult = await supabase.rpc("create_booking_with_stock", {
      p_items: uniqueBikeIds.map((bikeId) => ({ bike_id: bikeId, quantity: 1 })),
      p_start_time: startIso,
      p_end_time: endIso,
      p_payment_method_id: parsed.data.paymentMethodId,
      p_notes: normalizedNotes,
    });
  }

  const { data, error } = rpcResult;

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "RPC_ERROR",
        message: error.message || "Terjadi kendala saat membuat pesanan.",
      },
      { status: 500 }
    );
  }

  if (!isRpcBookingResult(data)) {
    return NextResponse.json(
      { ok: false, error: "UNEXPECTED_RESPONSE", message: "Respons server tidak dikenali." },
      { status: 500 }
    );
  }

  if (!data.ok) {
    const isConflict =
      data.error === "BIKE_CONFLICT" || data.error === "STOCK_CONFLICT";
    const statusCode =
      data.error === "UNAUTHORIZED" ? 401 : isConflict ? 409 : 400;
    const rawRecord = data as Record<string, unknown>;
    const conflictBikeIds = Array.isArray(rawRecord.conflict_bike_ids)
      ? (rawRecord.conflict_bike_ids as string[])
      : Array.isArray(data.conflicts)
        ? data.conflicts.map((c) => c.bike_id)
        : undefined;

    return NextResponse.json(
      {
        ok: false,
        error: data.error ?? "BOOKING_FAILED",
        message: data.message ?? "Pesanan gagal dibuat.",
        conflictBikeIds,
      },
      { status: statusCode }
    );
  }

  const parsedTotal = Number(data.total_amount);
  const payload: CreateBookingApiResponse = {
    ok: true,
    bookingId: data.booking_id,
    bookingCode: data.booking_code,
    holdExpiresAt: data.hold_expires_at,
    totalAmount: Number.isFinite(parsedTotal) ? parsedTotal : 0,
  };

  return NextResponse.json(payload, { status: 201 });
}
