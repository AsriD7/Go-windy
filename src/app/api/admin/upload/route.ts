import { NextResponse } from "next/server";
import { getOptionalAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_BUCKETS = ["bike-images", "payment-qris"] as const;
const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function extFromName(name: string): string {
  const parts = name.split(".");
  const ext = parts.length > 1 ? parts.pop()!.toLowerCase() : "jpg";
  return ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "jpg";
}

export async function POST(request: Request) {
  const auth = await getOptionalAuth();
  if (!auth || auth.profile.role !== "admin") {
    return NextResponse.json(
      { ok: false, message: "Tidak diizinkan." },
      { status: 403 }
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const bucket = String(formData.get("bucket") ?? "");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, message: "Berkas tidak ditemukan." },
      { status: 400 }
    );
  }
  if (!ALLOWED_BUCKETS.includes(bucket as (typeof ALLOWED_BUCKETS)[number])) {
    return NextResponse.json(
      { ok: false, message: "Bucket tidak valid." },
      { status: 400 }
    );
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json(
      { ok: false, message: "Format harus JPG, PNG, atau WebP." },
      { status: 400 }
    );
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json(
      { ok: false, message: "Ukuran maksimal 5 MB." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extFromName(file.name)}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: false,
    contentType: file.type,
    cacheControl: "31536000",
  });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "Gagal mengunggah gambar. Pastikan bucket Storage tersedia." },
      { status: 500 }
    );
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return NextResponse.json({ ok: true, url: data.publicUrl });
}
