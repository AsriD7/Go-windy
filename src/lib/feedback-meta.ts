import type {
  CustomerFeedback,
  FeedbackCategory,
  FeedbackStatus,
} from "@/types/database";

export interface FeedbackCategoryMeta {
  value: FeedbackCategory;
  label: string;
  description: string;
}

export const FEEDBACK_CATEGORIES: FeedbackCategoryMeta[] = [
  {
    value: "complaint",
    label: "Keluhan",
    description: "Kendala saat sewa, pengembalian, atau pembayaran",
  },
  {
    value: "unit",
    label: "Kondisi Sepeda",
    description: "Rem, ban, rantai, baterai, atau kenyamanan unit",
  },
  {
    value: "service",
    label: "Pelayanan & Petugas",
    description: "Respons admin atau pelayanan di titik hub",
  },
  {
    value: "app",
    label: "Aplikasi & Pemesanan",
    description: "Bug tampilan, proses checkout, atau notifikasi",
  },
  {
    value: "suggestion",
    label: "Saran & Masukan",
    description: "Ide peningkatan layanan atau fitur baru",
  },
];

export const FEEDBACK_CATEGORY_MAP: Record<FeedbackCategory, string> = {
  complaint: "Keluhan",
  unit: "Kondisi Sepeda",
  service: "Pelayanan",
  app: "Aplikasi",
  suggestion: "Saran",
};

export const FEEDBACK_STATUS_META: Record<
  FeedbackStatus,
  { label: string; badgeClassName: string }
> = {
  new: {
    label: "Baru",
    badgeClassName:
      "border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  reviewed: {
    label: "Ditinjau",
    badgeClassName:
      "border-sky-600/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  },
  resolved: {
    label: "Selesai",
    badgeClassName:
      "border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
};

export interface CustomerFeedbackRow extends CustomerFeedback {
  booking_code: string | null;
}

export interface AdminFeedbackRow extends CustomerFeedback {
  customer_name: string;
  customer_phone: string | null;
  booking_code: string | null;
}
