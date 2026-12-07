import type { Json, UnitStatus } from "@/types/database";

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

export const UNIT_STATUS_META: Record<
  UnitStatus,
  {
    label: string;
    description: string;
    badgeClassName: string;
    isBookable: boolean;
  }
> = {
  available: {
    label: "Siap Disewa",
    description: "Unit aktif dan dapat dipilih sesuai ketersediaan jadwal.",
    badgeClassName: "bg-accent text-accent-foreground border-primary/20",
    isBookable: true,
  },
  maintenance: {
    label: "Perawatan",
    description: "Sedang dalam pengecekan teknis atau servis berkala.",
    badgeClassName: "bg-amber-500/10 text-amber-700 border-amber-500/30",
    isBookable: false,
  },
  inactive: {
    label: "Tidak Aktif",
    description: "Sementara tidak beroperasi untuk penyewaan.",
    badgeClassName: "bg-muted text-muted-foreground border-border",
    isBookable: false,
  },
};
