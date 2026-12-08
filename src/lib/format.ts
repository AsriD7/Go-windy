import type { Json } from "@/types/database";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return rupiahFormatter.format(safeAmount);
}

const SPEC_LABELS: Record<string, string> = {
  frame: "Rangka",
  gear: "Transmisi",
  brake: "Rem",
  wheel: "Ukuran Roda",
  motor: "Motor",
  battery: "Baterai",
  suspension: "Suspensi",
  weight: "Berat",
};

export interface BikeSpecItem {
  key: string;
  label: string;
  value: string;
}

export function parseBikeSpecs(specs: Json | null | undefined): BikeSpecItem[] {
  if (!specs || typeof specs !== "object" || Array.isArray(specs)) {
    return [];
  }

  return Object.entries(specs)
    .filter(([, value]) => typeof value === "string" || typeof value === "number")
    .map(([key, value]) => ({
      key,
      label:
        SPEC_LABELS[key.toLowerCase()] ??
        key.charAt(0).toUpperCase() + key.slice(1),
      value: String(value),
    }));
}

