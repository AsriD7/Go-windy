import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Location } from "@/types/database";

const NOW_ISO = "2026-12-08T00:00:00.000Z";

const PREVIEW_LOCATIONS: Location[] = [
  {
    id: "preview-hub-losari",
    name: "Hub Pantai Losari",
    slug: "hub-pantai-losari",
    area: "Anjungan City of Makassar",
    address: "Jl. Penghibur No. 12, Kec. Ujung Pandang, Makassar",
    landmark: "Dekat Masjid Amirul Mukminin",
    operating_hours: "06:00 - 22:00 WITA",
    maps_url: "https://maps.google.com/?q=-5.1436,119.4079",
    latitude: -5.1436,
    longitude: 119.4079,
    is_open: true,
    sort_order: 1,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-hub-cpi",
    name: "Hub CPI Center Point",
    slug: "hub-cpi-center-point",
    area: "Sunset Quay & Lego-Lego",
    address: "Kawasan Center Point of Indonesia, Sunset Cove, Makassar",
    landmark: "Pintu Masuk Kuliner Lego-Lego",
    operating_hours: "06:00 - 21:00 WITA",
    maps_url: "https://maps.google.com/?q=-5.1518,119.3992",
    latitude: -5.1518,
    longitude: 119.3992,
    is_open: true,
    sort_order: 2,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-hub-rotterdam",
    name: "Hub Benteng Rotterdam",
    slug: "hub-benteng-rotterdam",
    area: "Wisata Sejarah Fort Rotterdam",
    address: "Jl. Ujung Pandang No. 1, Bulo Gading, Makassar",
    landmark: "Gerbang Utama Sisi Timur",
    operating_hours: "07:00 - 19:00 WITA",
    maps_url: "https://maps.google.com/?q=-5.1340,119.4053",
    latitude: -5.134,
    longitude: 119.4053,
    is_open: true,
    sort_order: 3,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-hub-unhas",
    name: "Hub Taman Macan & Unhas",
    slug: "hub-taman-macan-unhas",
    area: "Jalur Hijau & Kampus Tamalanrea",
    address: "Jl. Perintis Kemerdekaan KM 10 / Area Danau Unhas, Makassar",
    landmark: "Area Parkir Danau Unhas",
    operating_hours: "06:00 - 20:00 WITA",
    maps_url: "https://maps.google.com/?q=-5.1319,119.4883",
    latitude: -5.1319,
    longitude: 119.4883,
    is_open: true,
    sort_order: 4,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
];

export async function getLocations(options?: { onlyOpen?: boolean }): Promise<{
  locations: Location[];
  isPreviewMode: boolean;
}> {
  const onlyOpen = options?.onlyOpen ?? false;

  if (!isSupabaseConfigured()) {
    return {
      locations: onlyOpen
        ? PREVIEW_LOCATIONS.filter((loc) => loc.is_open)
        : PREVIEW_LOCATIONS,
      isPreviewMode: true,
    };
  }

  const supabase = await createClient();
  let query = supabase
    .from("locations")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (onlyOpen) {
    query = query.eq("is_open", true);
  }

  const { data, error } = await query;
  if (error || !data) {
    return { locations: [], isPreviewMode: false };
  }

  return { locations: data, isPreviewMode: false };
}

/**
 * Normalisasi nomor Indonesia (08xx -> 628xx) untuk tautan wa.me.
 */
export function normalizeWhatsAppNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function buildAdminWhatsAppUrl(
  rawNumber: string | null | undefined,
  message?: string
): string | null {
  const normalized = normalizeWhatsAppNumber(rawNumber);
  if (!normalized) return null;
  const base = `https://wa.me/${normalized}`;
  if (!message?.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}

export function slugifyLocationName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function getPrimaryLocation(): Promise<Location | null> {
  if (!isSupabaseConfigured()) {
    return (
      PREVIEW_LOCATIONS.find((loc) => loc.is_open) ??
      PREVIEW_LOCATIONS[0] ??
      null
    );
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("locations")
    .select("*")
    .eq("is_open", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (data) return data;

  const { data: fallback } = await supabase
    .from("locations")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return fallback ?? null;
}

export { getLocationMapsHref } from "@/lib/location-helpers";