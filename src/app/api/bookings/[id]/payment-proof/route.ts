import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

const bookingIdSchema = z.string().uuid("ID pesanan tidak valid.");

interface RpcProofSuccess {
  ok: true;
  booking_id: string;
  payment_id: string;
  proof_url: string;
}

interface RpcProofError {
  ok: false;
  error?: string;
  message?: string;
}

type RpcProofResult = RpcProofSuccess | RpcProofError;

function isRpcProofResult(value: unknown): value is RpcProofResult {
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
        message: "Silakan masuk terlebih dahulu untuk mengunggah bukti pembayaran.",
      },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "INVALID_FORM_DATA",
        message: "Format unggahan tidak valid.",
      },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  const notesEntry = formData.get("notes");

  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return NextResponse.json(
      {
        ok: false,
        error: "MISSING_FILE",
        message: "Pilih foto atau dokumen bukti pembayaran terlebih dahulu.",
      },
      { status: 400 }
    );
  }

  const extension = ALLOWED_MIME_TYPES[fileEntry.type.toLowerCase()];
  if (!extension) {
    return NextResponse.json(
      {
        ok: false,
        error: "UNSUPPORTED_FILE_TYPE",
        message: "Format berkas harus JPG, PNG, WebP, atau PDF.",
      },
      { status: 400 }
    );
  }

  if (fileEntry.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        error: "FILE_TOO_LARGE",
        message: "Ukuran bukti pembayaran maksimal 5 MB.",
      },
      { status: 400 }
    );
  }

  const rawNotes = typeof notesEntry === "string" ? notesEntry.trim() : "";
  if (rawNotes.length > 300) {
    return NextResponse.json(
      {
        ok: false,
        error: "NOTES_TOO_LONG",
        message: "Catatan pembayaran maksimal 300 karakter.",
      },
      { status: 400 }
    );
  }

  // Validasi awal kepemilikan & status hold sebelum mengunggah file ke Storage
  const { data: booking } = await supabase
    .from("bookings")
    .select("id, booking_status, hold_expires_at")
    .eq("id", bookingId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json(
      {
        ok: false,
        error: "NOT_FOUND",
        message: "Pesanan tidak ditemukan.",
      },
      { status: 404 }
    );
  }

  if (
    booking.booking_status === "pending_payment" &&
    booking.hold_expires_at &&
    new Date(booking.hold_expires_at).getTime() <= Date.now()
  ) {
    await supabase.rpc("expire_stale_holds");
    return NextResponse.json(
      {
        ok: false,
        error: "HOLD_EXPIRED",
        message:
          "Batas waktu pembayaran (hold) telah habis. Silakan buat pesanan baru.",
      },
      { status: 409 }
    );
  }

  if (
    booking.booking_status !== "pending_payment" &&
    booking.booking_status !== "pending_verification"
  ) {
    return NextResponse.json(
      {
        ok: false,
        error: "INVALID_STATUS",
        message:
          "Bukti pembayaran tidak dapat diunggah untuk status pesanan saat ini.",
      },
      { status: 400 }
    );
  }

  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const storagePath = `${user.id}/${bookingId}/${Date.now()}-${randomSuffix}.${extension}`;
  const arrayBuffer = await fileEntry.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("payment-proofs")
    .upload(storagePath, arrayBuffer, {
      contentType: fileEntry.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      {
        ok: false,
        error: "UPLOAD_FAILED",
        message:
          uploadError.message ||
          "Gagal mengunggah berkas bukti pembayaran ke server.",
      },
      { status: 500 }
    );
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "submit_payment_proof",
    {
      p_booking_id: bookingId,
      p_proof_url: storagePath,
      p_notes: rawNotes || null,
    }
  );

  if (rpcError || !isRpcProofResult(rpcData) || !rpcData.ok) {
    await supabase.storage.from("payment-proofs").remove([storagePath]);

    const errorCode =
      !rpcError && isRpcProofResult(rpcData) && !rpcData.ok
        ? rpcData.error ?? "SUBMIT_FAILED"
        : "RPC_ERROR";
    const message =
      !rpcError && isRpcProofResult(rpcData) && !rpcData.ok && rpcData.message
        ? rpcData.message
        : rpcError?.message || "Gagal menyimpan data bukti pembayaran.";

    const statusCode =
      errorCode === "HOLD_EXPIRED"
        ? 409
        : errorCode === "NOT_FOUND"
          ? 404
          : errorCode === "UNAUTHORIZED"
            ? 401
            : rpcError
              ? 500
              : 400;

    return NextResponse.json(
      {
        ok: false,
        error: errorCode,
        message,
      },
      { status: statusCode }
    );
  }

  const { data: signedData } = await supabase.storage
    .from("payment-proofs")
    .createSignedUrl(storagePath, 3600);

  return NextResponse.json({
    ok: true,
    bookingId: rpcData.booking_id,
    paymentId: rpcData.payment_id,
    proofPath: rpcData.proof_url,
    signedUrl: signedData?.signedUrl ?? null,
  });
}
