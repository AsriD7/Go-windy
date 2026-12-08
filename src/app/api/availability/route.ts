import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const baseSchema = z.object({
  bikeIds: z.array(z.string().min(1, "ID sepeda tidak valid.")).min(1, "Pilih minimal 1 sepeda.").max(20),
  startTime: z.string().datetime({ offset: true, message: "Format waktu mulai tidak valid." }),
  endTime: z.string().datetime({ offset: true, message: "Format waktu selesai tidak valid." }),
});

const uuidSchema = z.string().uuid("ID sepeda tidak valid.");

export interface BikeAvailabilityResult {
  bikeId: string;
  isAvailable: boolean;
  conflictReason: string | null;
}

function isMissingRpcError(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "PGRST202" ||
    Boolean(error.message?.includes("Could not find the function public.check_bike_availability"))
  );
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = baseSchema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        error:
          firstIssue?.code === "invalid_type"
            ? "Parameter ketersediaan tidak lengkap atau tidak valid."
            : firstIssue?.message ?? "Parameter tidak valid.",
      },
      { status: 400 }
    );
  }

  const startDate = new Date(parsed.data.startTime);
  const endDate = new Date(parsed.data.endTime);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return NextResponse.json({ ok: false, error: "Tanggal tidak valid." }, { status: 400 });
  }
  if (endDate.getTime() <= startDate.getTime()) {
    return NextResponse.json({ ok: false, error: "Waktu selesai harus setelah mulai." }, { status: 400 });
  }
  if (startDate.getTime() < Date.now() - 2 * 60 * 1000) {
    return NextResponse.json({ ok: false, error: "Waktu mulai sudah terlewat." }, { status: 400 });
  }

  const uniqueIds = Array.from(new Set(parsed.data.bikeIds));

  if (!isSupabaseConfigured()) {
    const results: BikeAvailabilityResult[] = uniqueIds.map((id) => ({
      bikeId: id,
      isAvailable: true,
      conflictReason: null,
    }));
    return NextResponse.json({ ok: true, isPreviewMode: true, allAvailable: true, results });
  }

  for (const id of uniqueIds) {
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return NextResponse.json({ ok: false, error: "ID sepeda tidak valid." }, { status: 400 });
    }
  }

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("settings")
    .select("min_rental_hours, max_rental_hours")
    .eq("id", 1)
    .maybeSingle();
  const minHours = settings?.min_rental_hours ?? 1;
  const maxHours = settings?.max_rental_hours ?? 12;
  const durationHours = (endDate.getTime() - startDate.getTime()) / 3_600_000;
  if (durationHours < minHours || durationHours > maxHours) {
    return NextResponse.json(
      { ok: false, error: `Durasi sewa harus antara ${minHours} hingga ${maxHours} jam.` },
      { status: 400 }
    );
  }

  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();

  const { data, error } = await supabase.rpc("check_bike_availability", {
    p_bike_ids: uniqueIds,
    p_start_time: startIso,
    p_end_time: endIso,
  });

  if (error && isMissingRpcError(error)) {
    const fallback = await supabase.rpc("check_bikes_availability", {
      p_items: uniqueIds.map((bikeId) => ({ bike_id: bikeId, quantity: 1 })),
      p_start_time: startIso,
      p_end_time: endIso,
    });

    if (fallback.error) {
      return NextResponse.json(
        { ok: false, error: fallback.error.message || "Gagal memeriksa ketersediaan." },
        { status: 500 }
      );
    }

    const fallbackRows = fallback.data ?? [];
    const results: BikeAvailabilityResult[] = uniqueIds.map((id) => {
      const row = fallbackRows.find((r) => r.bike_id === id);
      if (!row) return { bikeId: id, isAvailable: false, conflictReason: "Sepeda tidak ditemukan." };
      return {
        bikeId: id,
        isAvailable: row.is_available,
        conflictReason: row.is_available ? null : "Sudah ada booking pada jam tersebut",
      };
    });

    return NextResponse.json({
      ok: true,
      isPreviewMode: false,
      allAvailable: results.every((r) => r.isAvailable),
      results,
    });
  }

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message || "Gagal memeriksa ketersediaan." },
      { status: 500 }
    );
  }

  const rows = data ?? [];
  const results: BikeAvailabilityResult[] = uniqueIds.map((id) => {
    const row = rows.find((r) => r.bike_id === id);
    if (!row) return { bikeId: id, isAvailable: false, conflictReason: "Sepeda tidak ditemukan." };
    return { bikeId: id, isAvailable: row.is_available, conflictReason: row.conflict_reason };
  });

  return NextResponse.json({
    ok: true,
    isPreviewMode: false,
    allAvailable: results.every((r) => r.isAvailable),
    results,
  });
}
