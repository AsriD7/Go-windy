import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Bike, Category, Settings } from "@/types/database";

export type CatalogSort = "featured" | "price_asc" | "price_desc";

export interface CatalogCategorySummary {
  id: string;
  name: string;
  slug: string;
  code: string;
  description: string | null;
  sort_order: number;
}

export interface CatalogBikeItem extends Bike {
  category: CatalogCategorySummary;
}

export interface CatalogQueryParams {
  categorySlug?: string;
  search?: string;
  sort?: CatalogSort;
}

export interface CatalogDataResult {
  categories: Category[];
  bikes: CatalogBikeItem[];
  isPreviewMode: boolean;
}

export interface RentalRulesSummary {
  buffer_minutes: number;
  hold_minutes: number;
  cancel_window_minutes: number;
  min_rental_hours: number;
  max_rental_hours: number;
  open_time: string;
  close_time: string;
  rental_policy: string;
  refund_policy: string;
  admin_whatsapp: string | null;
  admin_phone: string | null;
}

export interface BikeDetailResult {
  bike: CatalogBikeItem;
  rules: RentalRulesSummary;
  isPreviewMode: boolean;
}

const DEFAULT_RENTAL_RULES: RentalRulesSummary = {
  buffer_minutes: 30,
  hold_minutes: 10,
  cancel_window_minutes: 60,
  min_rental_hours: 1,
  max_rental_hours: 12,
  open_time: "07:00",
  close_time: "19:00",
  rental_policy:
    "Wajib menunjukkan kartu identitas asli saat pengambilan unit. Keterlambatan pengembalian dapat dikenakan biaya tambahan sesuai tarif per jam.",
  refund_policy:
    "Pembatalan sebelum batas waktu dapat diajukan pengembalian dana sesuai kebijakan pengelola.",
  admin_whatsapp: null,
  admin_phone: null,
};

const NOW_ISO = "2026-12-07T00:00:00.000Z";

const PREVIEW_CATEGORIES: Category[] = [
  {
    id: "preview-cat-mtb",
    name: "Mountain Bike",
    slug: "mtb",
    code: "MTB",
    description: "Suspensi tangguh untuk jalur menanjak dan permukaan tanah berbatu.",
    sort_order: 1,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-cat-folding",
    name: "Sepeda Lipat",
    slug: "folding",
    code: "FLD",
    description: "Ringkas, ringan, dan praktis untuk berkeliling area kota.",
    sort_order: 2,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-cat-city",
    name: "City Bike",
    slug: "city",
    code: "CTY",
    description: "Posisi duduk tegak dan nyaman untuk perjalanan santai harian.",
    sort_order: 3,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-cat-ebike",
    name: "Electric Bike",
    slug: "ebike",
    code: "EBK",
    description: "Bantuan kayuhan elektrik untuk rute jarak jauh tanpa cepat lelah.",
    sort_order: 4,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
];

const PREVIEW_BIKES: Bike[] = [
  {
    id: "preview-bike-premier",
    category_id: "preview-cat-mtb",
    name: "Polygon Premier 5",
    slug: "polygon-premier-5",
    description:
      "MTB hardtail serbaguna dengan suspensi depan 120mm dan rem cakram hidrolik.",
    specs: { frame: "AL6 Alloy", gear: "16-Speed Shimano", wheel: "27.5 inch" },
    hourly_rate: 25000,
    image_url: null,
    stock: 2,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-bike-cleave",
    category_id: "preview-cat-mtb",
    name: "Thrill Cleave 3.0",
    slug: "thrill-cleave-3",
    description:
      "Stabil di jalur semi off-road dengan geometri nyaman untuk pemula maupun rutin.",
    specs: { frame: "Alloy 6061", gear: "21-Speed Shimano", wheel: "27.5 inch" },
    hourly_rate: 22000,
    image_url: null,
    stock: 1,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-bike-troy",
    category_id: "preview-cat-folding",
    name: "Element Troy X",
    slug: "element-troy-x",
    description:
      "Sepeda lipat chromoly lincah dengan mekanisme lipat cepat di bawah 15 detik.",
    specs: { frame: "Chromoly", gear: "10-Speed Sensah", wheel: "16 inch" },
    hourly_rate: 20000,
    image_url: null,
    stock: 2,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-bike-london",
    category_id: "preview-cat-city",
    name: "London Taxi CRB 26",
    slug: "london-taxi-crb-26",
    description:
      "Desain klasik dengan keranjang depan dan sadel empuk untuk rute pantai atau kota.",
    specs: { frame: "Hi-Ten Steel", gear: "6-Speed Shimano", wheel: "26 inch" },
    hourly_rate: 18000,
    image_url: null,
    stock: 2,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: "preview-bike-kalosi",
    category_id: "preview-cat-ebike",
    name: "Polygon Kalosi Lanes Prime",
    slug: "polygon-kalosi-lanes-prime",
    description:
      "E-bike pedal assist bertenaga dengan jangkauan hingga 60 km per pengisian daya.",
    specs: { frame: "ALX Urban Alloy", motor: "250W Rear Hub", wheel: "27.5 inch" },
    hourly_rate: 40000,
    image_url: null,
    stock: 2,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
];

export function parseCatalogSort(rawSort?: string): CatalogSort {
  if (rawSort === "price_asc" || rawSort === "price_desc") {
    return rawSort;
  }
  return "featured";
}

function buildCatalogItems(
  categories: Category[],
  bikes: Bike[],
  params: CatalogQueryParams
): CatalogBikeItem[] {
  const categoryMap = new Map<string, Category>(categories.map((c) => [c.id, c]));
  const normalizedCategory = params.categorySlug?.trim().toLowerCase() ?? "";
  const normalizedSearch = params.search?.trim().toLowerCase() ?? "";

  const items: CatalogBikeItem[] = [];

  for (const bike of bikes) {
    const category = categoryMap.get(bike.category_id);
    if (!category) continue;
    if (normalizedCategory && category.slug.toLowerCase() !== normalizedCategory) continue;

    if (normalizedSearch) {
      const haystack = [bike.name, bike.description ?? "", category.name, category.code]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(normalizedSearch)) continue;
    }

    items.push({
      ...bike,
      hourly_rate: Math.max(0, toSafeNumber(bike.hourly_rate, 0)),
      stock: Math.max(0, Math.floor(toSafeNumber(bike.stock, 1))),
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        code: category.code,
        description: category.description,
        sort_order: Math.floor(toSafeNumber(category.sort_order, 0)),
      },
    });
  }

  const sort = params.sort ?? "featured";
  items.sort((a, b) => {
    if (sort === "price_asc") return a.hourly_rate - b.hourly_rate;
    if (sort === "price_desc") return b.hourly_rate - a.hourly_rate;
    return a.category.sort_order - b.category.sort_order || a.name.localeCompare(b.name);
  });

  return items;
}

function toSafeNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatTimeShort(value: string | null | undefined, fallback: string): string {
  if (typeof value !== "string" || value.trim().length < 4) return fallback;
  return value.length >= 5 ? value.slice(0, 5) : value;
}

function mapSettingsToRules(settings: Settings | null): RentalRulesSummary {
  if (!settings) return DEFAULT_RENTAL_RULES;
  const minHours = Math.max(1, Math.floor(toSafeNumber(settings.min_rental_hours, DEFAULT_RENTAL_RULES.min_rental_hours)));
  const maxHours = Math.max(minHours, Math.floor(toSafeNumber(settings.max_rental_hours, DEFAULT_RENTAL_RULES.max_rental_hours)));
  return {
    buffer_minutes: Math.max(0, Math.floor(toSafeNumber(settings.buffer_minutes, DEFAULT_RENTAL_RULES.buffer_minutes))),
    hold_minutes: Math.max(1, Math.floor(toSafeNumber(settings.hold_minutes, DEFAULT_RENTAL_RULES.hold_minutes))),
    cancel_window_minutes: Math.max(0, Math.floor(toSafeNumber(settings.cancel_window_minutes, DEFAULT_RENTAL_RULES.cancel_window_minutes))),
    min_rental_hours: minHours,
    max_rental_hours: maxHours,
    open_time: formatTimeShort(settings.open_time, DEFAULT_RENTAL_RULES.open_time),
    close_time: formatTimeShort(settings.close_time, DEFAULT_RENTAL_RULES.close_time),
    rental_policy: settings.rental_policy || DEFAULT_RENTAL_RULES.rental_policy,
    refund_policy: settings.refund_policy || DEFAULT_RENTAL_RULES.refund_policy,
    admin_whatsapp: settings.admin_whatsapp?.trim() || null,
    admin_phone: settings.admin_phone?.trim() || null,
  };
}

export const getCatalogData = cache(async (
  params: CatalogQueryParams = {}
): Promise<CatalogDataResult> => {
  if (!isSupabaseConfigured()) {
    return {
      categories: PREVIEW_CATEGORIES,
      bikes: buildCatalogItems(PREVIEW_CATEGORIES, PREVIEW_BIKES, params),
      isPreviewMode: true,
    };
  }

  const supabase = await createClient();
  const [categoriesRes, bikesRes] = await Promise.all([
    supabase.from("categories").select("*").eq("is_active", true).order("sort_order", { ascending: true }),
    supabase.from("bikes").select("*").eq("is_active", true).order("name", { ascending: true }),
  ]);

  const categories = categoriesRes.data ?? [];
  const bikes = bikesRes.data ?? [];

  return {
    categories,
    bikes: buildCatalogItems(categories, bikes, params),
    isPreviewMode: false,
  };
});

export async function getBikeDetailBySlug(
  slug: string
): Promise<BikeDetailResult | null> {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) return null;

  if (!isSupabaseConfigured()) {
    const bike = PREVIEW_BIKES.find((b) => b.slug.toLowerCase() === normalizedSlug);
    if (!bike) return null;
    const items = buildCatalogItems(PREVIEW_CATEGORIES, [bike], {});
    if (!items[0]) return null;
    return { bike: items[0], rules: DEFAULT_RENTAL_RULES, isPreviewMode: true };
  }

  const supabase = await createClient();
  const { data: bike } = await supabase
    .from("bikes")
    .select("*")
    .eq("slug", normalizedSlug)
    .eq("is_active", true)
    .maybeSingle();

  if (!bike) return null;

  const [categoryRes, settingsRes] = await Promise.all([
    supabase.from("categories").select("*").eq("id", bike.category_id).maybeSingle(),
    supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  const category = categoryRes.data;
  if (!category) return null;

  return {
    bike: {
      ...bike,
      hourly_rate: Math.max(0, toSafeNumber(bike.hourly_rate, 0)),
      stock: Math.max(0, Math.floor(toSafeNumber(bike.stock, 1))),
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        code: category.code,
        description: category.description,
        sort_order: Math.floor(toSafeNumber(category.sort_order, 0)),
      },
    },
    rules: mapSettingsToRules(settingsRes.data),
    isPreviewMode: false,
  };
}

export const getRentalRules = cache(async (): Promise<{
  rules: RentalRulesSummary;
  isPreviewMode: boolean;
}> => {
  if (!isSupabaseConfigured()) {
    return { rules: DEFAULT_RENTAL_RULES, isPreviewMode: true };
  }
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
  return { rules: mapSettingsToRules(data), isPreviewMode: false };
});
