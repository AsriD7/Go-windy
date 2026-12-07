// Simulasi READ-ONLY alur POST /api/availability untuk melihat error persisnya.
// Meniru src/app/api/availability/route.ts langkah demi langkah.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv(path = ".env.local") {
  const env = {};
  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, "");
  }
  return env;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY; // route pakai anon via createClient()
console.log("URL      :", url);
console.log("Key type : anon (sesuai route)");
console.log("Key prefix:", anonKey.slice(0, 14));
console.log("");

const supabase = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

// Payload contoh: 1 bike id (UUID valid format), mulai 1 jam dari sekarang, durasi 2 jam.
const startDate = new Date(Date.now() + 3600_000);
const endDate = new Date(startDate.getTime() + 2 * 3600_000);
const uniqueIds = ["00000000-0000-4000-8000-000000000000"];

async function main() {
  console.log("=== Langkah 1: baca settings (route abaikan error) ===");
  const { data: settings, error: setErr } = await supabase
    .from("settings")
    .select("min_rental_hours, max_rental_hours")
    .eq("id", 1)
    .maybeSingle();
  console.log("  data :", settings);
  console.log("  error:", setErr ? `${setErr.code ?? ""} ${setErr.message}` : "(none)");

  const minHours = settings?.min_rental_hours ?? 1;
  const maxHours = settings?.max_rental_hours ?? 12;
  const durationHours = (endDate.getTime() - startDate.getTime()) / 3_600_000;
  console.log(`  durasi ${durationHours} jam, batas ${minHours}-${maxHours} -> lolos=${durationHours >= minHours && durationHours <= maxHours}`);

  console.log("\n=== Langkah 2: panggil RPC check_bike_availability ===");
  const { data, error } = await supabase.rpc("check_bike_availability", {
    p_bike_ids: uniqueIds,
    p_start_time: startDate.toISOString(),
    p_end_time: endDate.toISOString(),
  });
  console.log("  data :", data);
  console.log("  error:", error ? JSON.stringify({ code: error.code, message: error.message, details: error.details, hint: error.hint }, null, 2) : "(none)");

  console.log("\n=== Respons yang dikembalikan route ke frontend ===");
  if (error) {
    console.log("  status: 500");
    console.log("  body  :", JSON.stringify({ ok: false, error: error.message || "Gagal memeriksa ketersediaan." }, null, 2));
  } else {
    console.log("  status: 200 (RPC sukses)");
    console.log("  body  :", JSON.stringify({ ok: true, results: data }, null, 2));
  }

  console.log("\n=== Yang dilihat pengguna di UI (cart-workspace.tsx) ===");
  const uiMsg = error ? (error.message || "Gagal memeriksa ketersediaan.") : "(tidak ada error)";
  console.log(`  toast.error + setCheckError("${uiMsg}")`);
}

main().catch((e) => { console.error("Fatal:", e); process.exit(1); });
