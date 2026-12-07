// Skrip diagnostik READ-ONLY untuk memeriksa koneksi Supabase dan objek database.
// Tidak ada INSERT/UPDATE/DELETE. Hanya SELECT dan pemanggilan RPC baca.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv(path = ".env.local") {
  const env = {};
  let text = "";
  try {
    text = readFileSync(path, "utf8");
  } catch {
    console.error(`Tidak bisa membaca ${path}`);
    process.exit(1);
  }
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let value = m[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[m[1]] = value;
  }
  return env;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url) {
  console.error("NEXT_PUBLIC_SUPABASE_URL kosong di .env.local");
  process.exit(1);
}

const key = serviceKey || anonKey;
const keyType = serviceKey ? "service_role" : "anon";
console.log(`URL       : ${url}`);
console.log(`Key type  : ${keyType}`);
console.log("");

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function countTable(table) {
  const { count, error } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });
  if (error) return { table, error: error.message, code: error.code };
  return { table, count };
}

async function main() {
  console.log("=== 1. Isi tabel ===");
  const tables = [
    "profiles",
    "categories",
    "bikes",
    "bike_units",
    "payment_methods",
    "settings",
    "bookings",
    "booking_items",
    "payments",
  ];
  for (const t of tables) {
    const r = await countTable(t);
    if (r.error) console.log(`  ${t.padEnd(16)} ERROR ${r.code ?? ""} ${r.error}`);
    else console.log(`  ${t.padEnd(16)} ${r.count} baris`);
  }

  console.log("\n=== 2. Cek RPC yang dipanggil aplikasi ===");
  const probes = [
    { name: "check_bike_availability", args: { p_bike_ids: [], p_start_time: new Date().toISOString(), p_end_time: new Date(Date.now() + 3600000).toISOString() } },
    { name: "check_bikes_availability", args: { p_items: [], p_start_time: new Date().toISOString(), p_end_time: new Date(Date.now() + 3600000).toISOString() } },
    { name: "expire_stale_holds", args: {} },
    { name: "generate_booking_code", args: {} },
  ];
  for (const p of probes) {
    const { error } = await supabase.rpc(p.name, p.args);
    if (error) {
      console.log(`  ${p.name.padEnd(28)} ERROR ${error.code ?? ""} ${error.message}`);
    } else {
      console.log(`  ${p.name.padEnd(28)} OK (callable)`);
    }
  }

  console.log("\n=== 3. Cek bucket Storage ===");
  const { data: buckets, error: bucketErr } = await supabase.storage.listBuckets();
  if (bucketErr) {
    console.log(`  ERROR ${bucketErr.message}`);
  } else {
    const names = buckets.map((b) => b.name);
    console.log(`  Bucket: ${names.join(", ") || "(kosong)"}`);
    for (const needed of ["payment-proofs", "bike-images", "payment-qris"]) {
      console.log(`  ${needed.padEnd(16)} ${names.includes(needed) ? "ada" : "TIDAK ADA"}`);
    }
  }

  console.log("\n=== 4. Sample 3 sepeda aktif ===");
  const { data: bikes, error: bikeErr } = await supabase
    .from("bikes")
    .select("id,name,slug,stock,is_active,category_id")
    .eq("is_active", true)
    .limit(3);
  if (bikeErr) console.log(`  ERROR ${bikeErr.message}`);
  else console.log(`  ${JSON.stringify(bikes, null, 2)}`);

  console.log("\n=== 5. Settings (id=1) ===");
  const { data: settings, error: setErr } = await supabase
    .from("settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (setErr) console.log(`  ERROR ${setErr.message}`);
  else console.log(`  ${JSON.stringify(settings, null, 2)}`);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
