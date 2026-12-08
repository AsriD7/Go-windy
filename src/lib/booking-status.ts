import type {
  BookingStatus,
  PaymentStatus,
  RentalStatus,
} from "@/types/database";

export interface StatusMeta {
  label: string;
  description: string;
  badgeClassName: string;
}

export const BOOKING_STATUS_META: Record<BookingStatus, StatusMeta> = {
  pending_payment: {
    label: "Menunggu Pembayaran",
    description:
      "Unit dikunci sementara. Selesaikan pembayaran sebelum batas waktu berakhir.",
    badgeClassName:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  pending_verification: {
    label: "Menunggu Verifikasi",
    description:
      "Bukti pembayaran telah dikirim dan sedang dicek oleh admin.",
    badgeClassName:
      "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  },
  confirmed: {
    label: "Terkonfirmasi",
    description:
      "Pembayaran terverifikasi. Sepeda siap diambil sesuai jadwal.",
    badgeClassName:
      "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
  rejected: {
    label: "Ditolak",
    description: "Bukti pembayaran ditolak oleh admin.",
    badgeClassName:
      "border-destructive/30 bg-destructive/10 text-destructive",
  },
  cancelled: {
    label: "Dibatalkan",
    description: "Pesanan telah dibatalkan.",
    badgeClassName: "border-border bg-muted text-muted-foreground",
  },
  expired: {
    label: "Kedaluwarsa",
    description:
      "Batas waktu pembayaran berakhir sehingga unit dilepas kembali.",
    badgeClassName: "border-border bg-muted text-muted-foreground",
  },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, StatusMeta> = {
  unpaid: {
    label: "Belum Bayar",
    description: "Belum ada bukti pembayaran yang diunggah.",
    badgeClassName:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  pending_verification: {
    label: "Dicek Admin",
    description: "Bukti transfer/QRIS sedang diverifikasi.",
    badgeClassName:
      "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  },
  verified: {
    label: "Terverifikasi",
    description: "Pembayaran telah dikonfirmasi valid.",
    badgeClassName:
      "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
  rejected: {
    label: "Ditolak",
    description: "Pembayaran ditolak, lihat catatan admin.",
    badgeClassName:
      "border-destructive/30 bg-destructive/10 text-destructive",
  },
};

export const RENTAL_STATUS_META: Record<RentalStatus, StatusMeta> = {
  not_picked_up: {
    label: "Belum Diambil",
    description: "Sepeda menunggu waktu pengambilan di lokasi.",
    badgeClassName: "border-border bg-secondary text-secondary-foreground",
  },
  rented: {
    label: "Sedang Disewa",
    description: "Unit sepeda sedang digunakan oleh pelanggan.",
    badgeClassName:
      "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
  awaiting_return: {
    label: "Menunggu Pengembalian",
    description: "Mendekati akhir durasi sewa, segera kembalikan unit.",
    badgeClassName:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  completed: {
    label: "Selesai",
    description: "Seluruh unit telah dikembalikan dengan baik.",
    badgeClassName: "border-primary/25 bg-accent text-accent-foreground",
  },
  overdue: {
    label: "Terlambat",
    description: "Waktu pengembalian telah melewati batas jadwal.",
    badgeClassName:
      "border-destructive/30 bg-destructive/10 text-destructive",
  },
};

const DISPLAY_TIMEZONE = "Asia/Makassar";

export function formatBookingDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: DISPLAY_TIMEZONE,
  }).format(date);
}

export function formatBookingTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "--:--";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: DISPLAY_TIMEZONE,
  })
    .format(date)
    .replace(".", ":");
}

export function formatBookingDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: DISPLAY_TIMEZONE,
  }).format(date);
  const timePart = formatBookingTime(iso);
  return `${datePart}, ${timePart} WITA`;
}

export function formatBookingTimeRange(
  startIso: string,
  endIso: string
): string {
  return `${formatBookingTime(startIso)} - ${formatBookingTime(endIso)} WITA`;
}

export function formatRealtimeWitaClock(timestampMs: number): string {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) return "--:--:-- WITA";
  const formatted = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: DISPLAY_TIMEZONE,
  })
    .format(new Date(timestampMs))
    .replaceAll(".", ":");
  return `${formatted} WITA`;
}

export function formatDurationClock(ms: number): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function isActiveRentalStatus(status: RentalStatus): boolean {
  return (
    status === "rented" ||
    status === "awaiting_return" ||
    status === "overdue"
  );
}

export interface BookingLateInfo {
  /** Sedang disewa dan sudah melewati end_time (atau berstatus overdue) */
  isCurrentlyOverdue: boolean;
  /** Sudah selesai, tetapi returned_at melewati end_time */
  wasReturnedLate: boolean;
  /** Total menit keterlambatan (0 jika tidak terlambat) */
  lateMinutes: number;
  /** Label durasi keterlambatan, mis. "45 mnt" atau "1 jam 20 mnt" */
  lateLabel: string;
}

export function formatLateDuration(totalMinutes: number): string {
  const mins = Math.max(0, Math.floor(totalMinutes));
  if (mins < 1) return "< 1 mnt";
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours === 0) return `${remMins} mnt`;
  if (remMins === 0) return `${hours} jam`;
  return `${hours} jam ${remMins} mnt`;
}

export function getBookingLateInfo(
  booking: {
    booking_status: BookingStatus;
    rental_status: RentalStatus;
    end_time: string;
    returned_at?: string | null;
  },
  nowMs: number = Date.now()
): BookingLateInfo {
  const endMs = new Date(booking.end_time).getTime();
  if (!Number.isFinite(endMs) || booking.booking_status !== "confirmed") {
    return {
      isCurrentlyOverdue: false,
      wasReturnedLate: false,
      lateMinutes: 0,
      lateLabel: "",
    };
  }

  if (booking.rental_status === "completed") {
    const returnedMs = booking.returned_at
      ? new Date(booking.returned_at).getTime()
      : NaN;
    if (Number.isFinite(returnedMs) && returnedMs > endMs) {
      const lateMinutes = Math.max(1, Math.ceil((returnedMs - endMs) / 60_000));
      return {
        isCurrentlyOverdue: false,
        wasReturnedLate: true,
        lateMinutes,
        lateLabel: formatLateDuration(lateMinutes),
      };
    }
    return {
      isCurrentlyOverdue: false,
      wasReturnedLate: false,
      lateMinutes: 0,
      lateLabel: "",
    };
  }

  const isActive = isActiveRentalStatus(booking.rental_status);
  const pastDeadline = nowMs > endMs;
  if (booking.rental_status === "overdue" || (isActive && pastDeadline)) {
    const lateMinutes = pastDeadline
      ? Math.max(1, Math.ceil((nowMs - endMs) / 60_000))
      : 0;
    return {
      isCurrentlyOverdue: true,
      wasReturnedLate: false,
      lateMinutes,
      lateLabel: lateMinutes > 0 ? formatLateDuration(lateMinutes) : "Lewat jadwal",
    };
  }

  return {
    isCurrentlyOverdue: false,
    wasReturnedLate: false,
    lateMinutes: 0,
    lateLabel: "",
  };
}

/** Transisi status penyewaan yang diizinkan untuk admin */
export const ALLOWED_RENTAL_TRANSITIONS: Record<RentalStatus, RentalStatus[]> = {
  not_picked_up: ["rented"],
  rented: ["awaiting_return", "overdue", "completed", "not_picked_up"],
  awaiting_return: ["rented", "overdue", "completed"],
  overdue: ["completed", "awaiting_return"],
  completed: ["rented", "overdue"],
};
