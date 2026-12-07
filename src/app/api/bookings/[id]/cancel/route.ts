import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const bookingIdSchema = z.string().uuid("ID pesanan tidak valid.");

const cancelBodySchema = z.object({
  reason: z
    .string()
    .trim()
    .max(300, "Alasan pembatalan maksimal 300 karakter.")
    .optional()
    .nullable(),
});

interface RpcCancelSuccess {
  ok: true;
  booking_id: string;
}

interface RpcCancelError {
  ok: false;
  error?: string;
  message?: string;
}

type RpcCancelResult = RpcCancelSuccess | RpcCancelError;

function isRpcCancelResult(value: unknown): value is RpcCancelResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return typeof record.ok === "boolean";
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: "SERVICE_UNAVAILABLE",
        message: "Konfigurasi Supabase belum diatur di .env.local.",
      },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const parsedId = bookingIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "INVALID_BOOKING_ID",
        message: "ID pesanan tidak valid.",
      },
      { status: 400 }
    );
  }
  const bookingId = parsedId.data;

  let rawBody: unknown = {};
  const contentLength = request.headers.get("content-length");
  if (contentLength !== "0") {
    try {
      const text = await request.text();
      if (text.trim().length > 0) {
        rawBody = JSON.parse(text);
      }
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error: "INVALID_JSON",
          message: "Format payload JSON tidak valid.",
        },
        { status: 400 }
      );
    }
  }

  const parsedBody = cancelBodySchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "VALIDATION_ERROR",
        message:
          parsedBody.error.issues[0]?.message ??
          "Alasan pembatalan tidak valid.",
      },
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
      {
        ok: false,
        error: "UNAUTHORIZED",
        message: "Silakan masuk terlebih dahulu untuk membatalkan pesanan.",
      },
      { status: 401 }
    );
  }

  const normalizedReason = parsedBody.data.reason?.trim() || null;

  const { data, error } = await supabase.rpc("cancel_customer_booking", {
    p_booking_id: bookingId,
    p_reason: normalizedReason,
  });

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "RPC_ERROR",
        message:
          error.message || "Terjadi kendala saat membatalkan pesanan.",
      },
      { status: 500 }
    );
  }

  if (!isRpcCancelResult(data)) {
    return NextResponse.json(
      {
        ok: false,
        error: "UNEXPECTED_RESPONSE",
        message: "Respons server tidak dikenali saat membatalkan pesanan.",
      },
      { status: 500 }
    );
  }

  if (!data.ok) {
    const statusCode =
      data.error === "UNAUTHORIZED"
        ? 401
        : data.error === "NOT_FOUND"
          ? 404
          : data.error === "CANCEL_WINDOW_EXCEEDED" ||
              data.error === "RENTAL_STARTED" ||
              data.error === "ALREADY_CLOSED"
            ? 409
            : 400;

    return NextResponse.json(
      {
        ok: false,
        error: data.error ?? "CANCEL_FAILED",
        message: data.message ?? "Pesanan tidak dapat dibatalkan.",
      },
      { status: statusCode }
    );
  }

  return NextResponse.json({
    ok: true,
    bookingId: data.booking_id,
  });
}
