"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Clock,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatBookingTime,
  formatDurationClock,
  formatRealtimeWitaClock,
} from "@/lib/booking-status";
import { cn } from "@/lib/utils";
import type { RentalStatus } from "@/types/database";

const DEFAULT_WARNING_MINUTES = 15;

export type RentalPhase = "normal" | "warning" | "overdue";

interface RentalCountdownProps {
  bookingId: string;
  bookingCode?: string;
  bikeSummary?: string;
  startTime: string;
  endTime: string;
  rentalStatus: RentalStatus;
  warningMinutes?: number;
  variant?: "hero" | "compact" | "banner";
  enableToastAlerts?: boolean;
  className?: string;
}

function subscribeToClock(onChange: () => void): () => void {
  const id = window.setInterval(onChange, 1000);
  return () => window.clearInterval(id);
}

function getClientNowSnapshot(): number {
  return Math.floor(Date.now() / 1000) * 1000;
}

function getServerNowSnapshot(): number {
  return 0;
}

function hasTriggeredSessionAlert(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function markSessionAlertTriggered(key: string): void {
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Abaikan jika sessionStorage tidak tersedia.
  }
}

export function RentalCountdown({
  bookingId,
  bookingCode,
  bikeSummary,
  startTime,
  endTime,
  rentalStatus,
  warningMinutes = DEFAULT_WARNING_MINUTES,
  variant = "hero",
  enableToastAlerts = true,
  className,
}: RentalCountdownProps) {
  const nowMs = useSyncExternalStore(
    subscribeToClock,
    getClientNowSnapshot,
    getServerNowSnapshot
  );

  const startMs = useMemo(() => new Date(startTime).getTime(), [startTime]);
  const endMs = useMemo(() => new Date(endTime).getTime(), [endTime]);
  const isValidRange =
    Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs;

  const isHydrated = nowMs > 0;
  const diffMs = isHydrated && Number.isFinite(endMs) ? endMs - nowMs : 0;
  const warningThresholdMs = warningMinutes * 60 * 1000;

  const phase: RentalPhase = useMemo(() => {
    if (rentalStatus === "overdue") return "overdue";
    if (!isHydrated) {
      return rentalStatus === "awaiting_return" ? "warning" : "normal";
    }
    if (diffMs <= 0) return "overdue";
    if (rentalStatus === "awaiting_return" || diffMs <= warningThresholdMs) {
      return "warning";
    }
    return "normal";
  }, [diffMs, isHydrated, rentalStatus, warningThresholdMs]);

  const remainingMs = Math.max(0, diffMs);
  const overdueMs = Math.max(0, -diffMs);
  const deadlineTimeLabel = formatBookingTime(endTime);
  const realtimeClockLabel = formatRealtimeWitaClock(nowMs);

  const progressPercent = useMemo(() => {
    if (!isHydrated || !isValidRange) return 0;
    const elapsed = nowMs - startMs;
    const total = endMs - startMs;
    if (total <= 0) return 100;
    return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
  }, [endMs, isHydrated, isValidRange, nowMs, startMs]);

  useEffect(() => {
    if (!enableToastAlerts || !isHydrated) return;

    const codeLabel = bookingCode ? ` (${bookingCode})` : "";

    if (phase === "warning") {
      const warnKey = `kayuh:rental-warn:${bookingId}`;
      if (!hasTriggeredSessionAlert(warnKey)) {
        markSessionAlertTriggered(warnKey);
        toast.warning(`Waktu sewa hampir habis${codeLabel}`, {
          description: `Batas pengembalian pukul ${deadlineTimeLabel} WITA. Segera kembalikan sepeda agar tidak terkena denda keterlambatan.`,
          duration: 8000,
        });
      }
    }

    if (phase === "overdue") {
      const overdueKey = `kayuh:rental-overdue:${bookingId}`;
      if (!hasTriggeredSessionAlert(overdueKey)) {
        markSessionAlertTriggered(overdueKey);
        toast.error(`Waktu sewa telah habis${codeLabel}!`, {
          description:
            "Batas pengembalian telah terlewati. Pengembalian terlambat dikenakan denda keterlambatan sesuai ketentuan sewa.",
          duration: 12000,
        });
      }
    }
  }, [bookingCode, bookingId, deadlineTimeLabel, enableToastAlerts, isHydrated, phase]);

  if (variant === "compact") {
    return (
      <div
        role={phase === "normal" ? "status" : "alert"}
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium",
          phase === "overdue" &&
            "border-destructive/40 bg-destructive/10 text-destructive",
          phase === "warning" &&
            "border-amber-500/40 bg-amber-500/15 text-amber-900 dark:text-amber-200",
          phase === "normal" &&
            "border-emerald-600/25 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200",
          className
        )}
      >
        <span className="inline-flex items-center gap-1.5">
          {phase === "overdue" ? (
            <AlertOctagon className="h-3.5 w-3.5 shrink-0 animate-pulse" />
          ) : phase === "warning" ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Clock className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>
            {phase === "overdue"
              ? "Waktu habis â€” denda keterlambatan berlaku"
              : phase === "warning"
                ? "Waktu sewa hampir habis"
                : "Sedang disewa"}
          </span>
        </span>

        <span className="font-mono font-semibold tabular-nums">
          {!isHydrated
            ? "--:--:--"
            : phase === "overdue"
              ? `+${formatDurationClock(overdueMs)}`
              : formatDurationClock(remainingMs)}
        </span>
      </div>
    );
  }

  if (variant === "banner") {
    return (
      <div
        role={phase === "normal" ? "status" : "alert"}
        className={cn(
          "w-full border-b px-4 py-2.5 text-xs transition-colors",
          phase === "overdue" &&
            "border-destructive/40 bg-destructive text-white",
          phase === "warning" &&
            "border-amber-500/40 bg-amber-500 text-amber-950",
          phase === "normal" &&
            "border-primary/20 bg-primary text-primary-foreground",
          className
        )}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {phase === "overdue" ? (
              <AlertOctagon className="h-4 w-4 shrink-0 animate-pulse" />
            ) : phase === "warning" ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <Radio className="h-3.5 w-3.5 shrink-0 animate-pulse" />
            )}
            <div className="min-w-0 truncate">
              <span className="font-semibold">
                {phase === "overdue"
                  ? "Waktu sewa habis! Keterlambatan kena denda"
                  : phase === "warning"
                    ? "Waktu sewa hampir habis â€” segera kembalikan"
                    : "Sewa aktif"}
              </span>
              {bikeSummary ? (
                <span className="ml-1.5 hidden opacity-90 sm:inline">
                  â€¢ {bikeSummary}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden font-mono text-[11px] tabular-nums opacity-90 md:inline">
              {realtimeClockLabel}
            </span>
            <span
              className={cn(
                "rounded-lg px-2 py-0.5 font-mono text-xs font-bold tabular-nums",
                phase === "warning"
                  ? "bg-amber-950/15 text-amber-950"
                  : "bg-black/20 text-white"
              )}
            >
              {!isHydrated
                ? "--:--:--"
                : phase === "overdue"
                  ? `Telat +${formatDurationClock(overdueMs)}`
                  : `Sisa ${formatDurationClock(remainingMs)}`}
            </span>
            <Link
              href={`/bookings/${bookingId}`}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-90",
                phase === "warning"
                  ? "bg-amber-950 text-amber-50"
                  : "bg-white/20 text-white hover:bg-white/30"
              )}
            >
              Detail
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Variant: hero (halaman detail pesanan)
  return (
    <div
      role={phase === "normal" ? "status" : "alert"}
      className={cn(
        "space-y-4 rounded-2xl border p-4 sm:p-5",
        phase === "overdue" &&
          "border-destructive/40 bg-destructive/10 text-destructive",
        phase === "warning" &&
          "border-amber-500/40 bg-amber-500/12 text-amber-950 dark:text-amber-100",
        phase === "normal" &&
          "border-emerald-600/25 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100",
        className
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              phase === "overdue" && "bg-destructive text-white",
              phase === "warning" && "bg-amber-500 text-amber-950",
              phase === "normal" && "bg-emerald-600 text-white"
            )}
          >
            {phase === "overdue" ? (
              <AlertOctagon className="h-5 w-5 animate-pulse" />
            ) : phase === "warning" ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <Clock className="h-5 w-5" />
            )}
          </div>

          <div className="space-y-1">
            <p className="text-sm font-semibold sm:text-base">
              {phase === "overdue"
                ? "Waktu Sewa Telah Habis â€” Denda Keterlambatan Berlaku"
                : phase === "warning"
                  ? "Peringatan: Waktu Sewa Hampir Habis!"
                  : "Penyewaan Sedang Berlangsung"}
            </p>
            <p className="text-xs leading-relaxed opacity-90">
              {phase === "overdue"
                ? "Batas pengembalian sepeda sudah terlewati. Segera kembalikan unit ke lokasi agar akumulasi denda keterlambatan tidak bertambah."
                : phase === "warning"
                  ? `Sisa waktu sewa kurang dari ${warningMinutes} menit. Harap segera kembali ke lokasi pengembalian untuk menghindari denda keterlambatan.`
                  : "Nikmati perjalanan Anda dan pastikan mengembalikan sepeda sebelum batas waktu berakhir."}
            </p>
          </div>
        </div>

        <div className="shrink-0 rounded-2xl border border-black/5 bg-background/90 px-4 py-3 text-left shadow-xs sm:min-w-44 sm:text-right dark:border-white/10">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {phase === "overdue" ? "Durasi Terlambat" : "Sisa Waktu Sewa"}
          </p>
          <p
            className={cn(
              "mt-0.5 font-mono text-2xl font-bold tracking-tight tabular-nums",
              phase === "overdue"
                ? "text-destructive"
                : phase === "warning"
                  ? "text-amber-700 dark:text-amber-300"
                  : "text-foreground"
            )}
          >
            {!isHydrated
              ? "--:--:--"
              : phase === "overdue"
                ? `+${formatDurationClock(overdueMs)}`
                : formatDurationClock(remainingMs)}
          </p>
        </div>
      </div>

      {/* Progress bar durasi sewa */}
      {isValidRange && (
        <div className="space-y-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-700",
                phase === "overdue" &&
                  "bg-destructive",
                phase === "warning" &&
                  "bg-amber-500",
                phase === "normal" &&
                  "bg-emerald-600"
              )}
              style={{ width: `${phase === "overdue" ? 100 : progressPercent}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-mono font-medium tabular-nums">
              <span
                className={cn(
                  "h-2 w-2 rounded-full animate-pulse",
                  phase === "overdue"
                    ? "bg-destructive"
                    : phase === "warning"
                      ? "bg-amber-500"
                      : "bg-emerald-600"
                )}
              />
              Waktu sekarang: {realtimeClockLabel}
            </span>
            <span className="font-mono font-semibold tabular-nums">
              Batas kembali: {deadlineTimeLabel} WITA
            </span>
          </div>
        </div>
      )}

      {phase === "overdue" && (
        <div className="rounded-xl border border-destructive/30 bg-background/85 px-3.5 py-2.5 text-xs text-foreground">
          <p className="font-semibold text-destructive">
            Informasi Denda Keterlambatan
          </p>
          <p className="mt-0.5 leading-relaxed text-muted-foreground">
            Pengembalian melewati pukul {deadlineTimeLabel} WITA akan dikenakan
            denda keterlambatan sesuai ketentuan sewa. Hubungi petugas jika
            mengalami kendala di jalan.
          </p>
        </div>
      )}
    </div>
  );
}
