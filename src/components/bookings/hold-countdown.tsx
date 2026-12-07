"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface HoldCountdownProps {
  expiresAt: string;
  compact?: boolean;
  onExpired?: () => void;
  className?: string;
}

function getRemainingMs(expiresAt: string): number {
  const target = new Date(expiresAt).getTime();
  if (Number.isNaN(target)) return 0;
  return Math.max(0, target - Date.now());
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Wrapper memakai `key` agar state internal ter-reset otomatis ketika
 * expiresAt berubah, tanpa setState sinkron di dalam effect.
 */
export function HoldCountdown(props: HoldCountdownProps) {
  return <HoldCountdownInner key={props.expiresAt} {...props} />;
}

function HoldCountdownInner({
  expiresAt,
  compact = false,
  onExpired,
  className,
}: HoldCountdownProps) {
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    getRemainingMs(expiresAt)
  );
  const notifiedRef = useRef(false);
  const onExpiredRef = useRef(onExpired);

  useEffect(() => {
    onExpiredRef.current = onExpired;
  }, [onExpired]);

  useEffect(() => {
    if (getRemainingMs(expiresAt) <= 0) {
      if (!notifiedRef.current) {
        notifiedRef.current = true;
        onExpiredRef.current?.();
      }
      return;
    }

    const timer = window.setInterval(() => {
      const next = getRemainingMs(expiresAt);
      setRemainingMs(next);
      if (next <= 0) {
        window.clearInterval(timer);
        if (!notifiedRef.current) {
          notifiedRef.current = true;
          onExpiredRef.current?.();
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [expiresAt]);

  const isExpired = remainingMs <= 0;
  const isUrgent = !isExpired && remainingMs <= 120_000;

  if (compact) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums",
          isExpired
            ? "border-destructive/30 bg-destructive/10 text-destructive"
            : isUrgent
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
          className
        )}
      >
        {isExpired ? (
          <>
            <AlertTriangle className="h-3.5 w-3.5" />
            Waktu bayar habis
          </>
        ) : (
          <>
            <Clock className="h-3.5 w-3.5" />
            Sisa {formatRemaining(remainingMs)}
          </>
        )}
      </span>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5",
        isExpired
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : isUrgent
            ? "border-destructive/30 bg-destructive/10 text-destructive"
            : "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200",
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        {isExpired ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <div className="text-sm">
          <p className="font-semibold">
            {isExpired
              ? "Batas waktu pembayaran telah berakhir"
              : "Selesaikan pembayaran sebelum waktu hold berakhir"}
          </p>
          <p className="text-xs opacity-85">
            {isExpired
              ? "Unit dilepas kembali ke katalog. Buat pesanan baru jika ingin menyewa lagi."
              : "Unggah bukti transfer atau QRIS sebelum hitungan mundur mencapai 00:00."}
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-background/85 px-3.5 py-1.5 font-mono text-lg font-semibold tracking-tight tabular-nums text-foreground shadow-xs">
        {formatRemaining(remainingMs)}
      </div>
    </div>
  );
}
