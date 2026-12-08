"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Bike,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { RentalRulesSummary } from "@/lib/catalog";
import { getScheduleKey, useCart } from "@/lib/cart-store";
import { formatRupiah } from "@/lib/format";
import {
  formatLocalDateInput,
  formatMinutesToTime,
  formatReadableDate,
  getDefaultSchedule,
  getMaxDurationForStartTime,
  getStartTimeOptions,
  parseTimeToMinutes,
  validateScheduleSelection,
  type ScheduleSelection,
} from "@/lib/schedule";

interface CartWorkspaceProps {
  rules: RentalRulesSummary;
  isAuthenticated: boolean;
  isPreviewMode: boolean;
}

interface BikeAvailabilityResult {
  bikeId: string;
  isAvailable: boolean;
  conflictReason: string | null;
}

interface CheckState {
  signature: string;
  results: BikeAvailabilityResult[];
}

export function CartWorkspace({
  rules,
  isAuthenticated,
  isPreviewMode,
}: CartWorkspaceProps) {
  const router = useRouter();
  const {
    items,
    schedule,
    removeBike,
    setSchedule,
    markBikesAvailability,
    clearCart,
  } = useCart();

  const [fallbackSchedule] = useState<ScheduleSelection>(() =>
    getDefaultSchedule(rules)
  );
  const [todayDate] = useState<string>(() => formatLocalDateInput(new Date()));
  const [isChecking, setIsChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [checkState, setCheckState] = useState<CheckState | null>(null);

  const activeSchedule = schedule ?? fallbackSchedule;
  const startTimeOptions = useMemo(() => getStartTimeOptions(rules), [rules]);
  const maxDuration = useMemo(
    () => getMaxDurationForStartTime(activeSchedule.startTime, rules),
    [activeSchedule.startTime, rules]
  );
  const durationOptions = useMemo(() => {
    const list: number[] = [];
    for (let h = rules.min_rental_hours; h <= maxDuration; h += 1) list.push(h);
    return list.length > 0 ? list : [rules.min_rental_hours];
  }, [maxDuration, rules.min_rental_hours]);

  const validation = useMemo(
    () => validateScheduleSelection(activeSchedule, rules),
    [activeSchedule, rules]
  );

  const safeDurationHours = Number.isFinite(Number(activeSchedule.durationHours))
    ? Number(activeSchedule.durationHours)
    : rules.min_rental_hours;

  const activeScheduleKey = useMemo(
    () =>
      getScheduleKey({
        date: activeSchedule.date,
        startTime: activeSchedule.startTime,
        durationHours: safeDurationHours,
      }),
    [activeSchedule.date, activeSchedule.startTime, safeDurationHours]
  );

  const currentSignature = useMemo(() => {
    const key = items.map((i) => i.bikeId).sort().join(",");
    return `${key}|${activeScheduleKey}`;
  }, [items, activeScheduleKey]);

  const isCheckCurrent =
    checkState !== null && checkState.signature === currentSignature;
  const allVerifiedForCurrentSchedule =
    items.length > 0 &&
    items.every((item) => item.checkedScheduleKey === activeScheduleKey);
  const requiresAvailabilityCheck = !allVerifiedForCurrentSchedule;

  const resultMap = useMemo(() => {
    const map = new Map<string, BikeAvailabilityResult>();
    if (isCheckCurrent && checkState) {
      checkState.results.forEach((r) => map.set(r.bikeId, r));
    }
    return map;
  }, [checkState, isCheckCurrent]);

  const totalEstimatedAmount = useMemo(
    () =>
      items.reduce((sum, i) => {
        const rate = Number(i.hourlyRate);
        return sum + (Number.isFinite(rate) ? rate : 0);
      }, 0) * safeDurationHours,
    [items, safeDurationHours]
  );

  function updateSchedule(partial: Partial<ScheduleSelection>) {
    const next: ScheduleSelection = { ...activeSchedule, ...partial };
    const nextMax = getMaxDurationForStartTime(next.startTime, rules);
    const rawDuration = Number(next.durationHours);
    next.durationHours = Number.isFinite(rawDuration)
      ? Math.min(nextMax, Math.max(rules.min_rental_hours, Math.floor(rawDuration)))
      : rules.min_rental_hours;
    setSchedule(next);
    setCheckError(null);
  }

  async function handleCheckAvailability() {
    if (items.length === 0) {
      toast.error("Tambahkan minimal satu sepeda terlebih dahulu.");
      return;
    }
    const latest = validateScheduleSelection(activeSchedule, rules);
    if (!latest.valid || !latest.window) {
      setCheckError(latest.error ?? "Jadwal sewa tidak valid.");
      return;
    }
    setSchedule(activeSchedule);
    setIsChecking(true);
    setCheckError(null);
    try {
      const response = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bikeIds: items.map((i) => i.bikeId),
          startTime: latest.window.startIso,
          endTime: latest.window.endIso,
        }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
        results?: BikeAvailabilityResult[];
        allAvailable?: boolean;
      };
      if (!response.ok || !data.ok || !data.results) {
        const msg = data.error ?? "Gagal memeriksa ketersediaan.";
        setCheckError(msg);
        toast.error(msg);
        return;
      }
      setCheckState({ signature: currentSignature, results: data.results });
      const availableIds = data.results
        .filter((r) => r.isAvailable)
        .map((r) => r.bikeId);
      const unavailableIds = data.results
        .filter((r) => !r.isAvailable)
        .map((r) => r.bikeId);
      markBikesAvailability(availableIds, unavailableIds, {
        date: activeSchedule.date,
        startTime: activeSchedule.startTime,
        durationHours: safeDurationHours,
      });
      if (data.allAvailable) toast.success("Semua sepeda tersedia pada jadwal ini.");
      else toast.warning("Sebagian sepeda tidak tersedia pada jadwal ini.");
    } catch {
      const msg = "Tidak dapat menghubungi server. Coba lagi.";
      setCheckError(msg);
      toast.error(msg);
    } finally {
      setIsChecking(false);
    }
  }

  const canProceed =
    items.length > 0 && validation.valid && allVerifiedForCurrentSchedule;

  function handleProceed() {
    if (!validation.valid) {
      toast.error(validation.error ?? "Jadwal sewa tidak valid.");
      return;
    }
    if (!allVerifiedForCurrentSchedule) {
      toast.error("Jadwal berubah atau belum dicek. Periksa ketersediaan dulu.");
      return;
    }
    setSchedule(activeSchedule);
    if (!isAuthenticated) {
      router.push("/login?next=/checkout");
      return;
    }
    router.push("/checkout");
  }

  if (items.length === 0) {
    return (
      <section className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
          <ShoppingBag className="h-7 w-7" />
        </span>
        <h2 className="mt-5 font-display text-xl font-semibold text-foreground">
          Keranjang masih kosong
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Pilih sepeda dari katalog untuk mulai memesan.
        </p>
        <Link
          href="/katalog"
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Bike className="h-4 w-4" />
          Jelajahi Katalog
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-5 pb-28 md:pb-0">
      {isPreviewMode ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Mode pratinjau aktif: pengecekan memakai simulasi karena Supabase belum dikonfigurasi.</p>
        </div>
      ) : null}

      <section className="space-y-3">
        {items.map((item) => {
          const result = resultMap.get(item.bikeId);
          return (
            <div key={item.bikeId} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/katalog/${item.bikeSlug}`}
                    className="font-display text-base font-semibold text-foreground hover:text-primary"
                  >
                    {item.bikeName}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.categoryName}</p>
                  <p className="mt-1 text-sm font-semibold text-primary">
                    {formatRupiah(item.hourlyRate)}
                    <span className="text-[11px] font-normal text-muted-foreground">/jam</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    removeBike(item.bikeId);
                    toast.info(`${item.bikeName} dihapus.`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Hapus
                </button>
              </div>

              {isCheckCurrent && result ? (
                result.isAvailable ? (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-foreground">
                    <CheckCircle2 className="h-3 w-3" /> Tersedia
                  </span>
                ) : (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                    <XCircle className="h-3 w-3" /> {result.conflictReason ?? "Tidak tersedia"}
                  </span>
                )
              ) : item.checkedScheduleKey === activeScheduleKey ? (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-foreground">
                  <CheckCircle2 className="h-3 w-3" /> Tersedia
                </span>
              ) : null}
            </div>
          );
        })}

        <div className="flex items-center justify-between gap-2">
          <Link href="/katalog" className="text-sm font-semibold text-primary hover:underline">
            + Tambah sepeda
          </Link>
          <button
            type="button"
            onClick={() => {
              clearCart();
              toast.info("Keranjang dikosongkan.");
            }}
            className="text-xs text-muted-foreground hover:text-destructive"
          >
            Kosongkan
          </button>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <h2 className="font-display text-lg font-semibold tracking-tight">Kapan mau berangkat?</h2>

        <div className="space-y-1.5">
          <label htmlFor="rental-date" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" /> Tanggal sewa
          </label>
          <input
            id="rental-date"
            type="date"
            min={todayDate}
            value={activeSchedule.date}
            onChange={(e) => updateSchedule({ date: e.target.value })}
            className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="rental-start-time" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock className="h-3.5 w-3.5" /> Waktu mulai
            </label>
            <select
              id="rental-start-time"
              value={activeSchedule.startTime}
              onChange={(e) => updateSchedule({ startTime: e.target.value })}
              className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
            >
              {startTimeOptions.map((slot) => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rental-duration" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock className="h-3.5 w-3.5" /> Durasi
            </label>
            <select
              id="rental-duration"
              value={safeDurationHours}
              onChange={(e) => updateSchedule({ durationHours: Number(e.target.value) })}
              className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
            >
              {durationOptions.map((h) => (
                <option key={h} value={h}>{h} jam</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-accent/60 px-3.5 py-2.5 text-sm">
          <span className="text-muted-foreground">Selesai pukul</span>
          <span className="font-semibold text-accent-foreground">
            {formatMinutesToTime(
              parseTimeToMinutes(activeSchedule.startTime) + safeDurationHours * 60
            )}
          </span>
        </div>

        {!validation.valid && validation.error ? (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{validation.error}</span>
          </div>
        ) : null}
        {checkError ? (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{checkError}</span>
          </div>
        ) : null}

        {allVerifiedForCurrentSchedule ? (
          <div className="flex items-start gap-2 rounded-xl bg-secondary/70 px-3.5 py-2.5 text-xs">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>Ketersediaan sudah terverifikasi untuk jadwal ini. Stok divalidasi ulang saat lanjut ke pembayaran.</span>
          </div>
        ) : isCheckCurrent ? (
          <div className="flex items-start gap-2 rounded-xl bg-secondary/70 px-3.5 py-2.5 text-xs">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>Sebagian sepeda tidak tersedia pada jadwal ini. Hapus atau ubah jadwal, lalu cek ulang.</span>
          </div>
        ) : (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Jadwal berubah atau belum dicek untuk semua sepeda. Cek ketersediaan dulu sebelum lanjut.</span>
          </div>
        )}
      </section>

      <section className="hidden space-y-3 rounded-2xl border border-border bg-card p-5 md:block">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {items.length} sepeda / {safeDurationHours} jam / {formatReadableDate(activeSchedule.date)}
          </span>
          <span className="font-display text-xl font-bold text-primary">{formatRupiah(totalEstimatedAmount)}</span>
        </div>
        {requiresAvailabilityCheck ? (
          <button
            type="button"
            disabled={isChecking || !validation.valid}
            onClick={handleCheckAvailability}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-accent px-5 text-sm font-semibold text-accent-foreground hover:bg-accent/80 disabled:opacity-50"
          >
            {isChecking ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {isCheckCurrent ? "Validasi ulang" : "Cek ketersediaan"}
          </button>
        ) : null}
        <button
          type="button"
          disabled={!canProceed}
          onClick={handleProceed}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {isAuthenticated ? "Lanjut ke pembayaran" : "Masuk untuk lanjut"}
          <ArrowRight className="h-4 w-4" />
        </button>
        <div className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>Sepeda dikunci {rules.hold_minutes} menit saat menuju pembayaran. Pembayaran diverifikasi manual.</p>
        </div>
      </section>

      <div
        className="fixed inset-x-0 z-30 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-md md:hidden"
        style={{ bottom: "calc(4rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">
              {items.length} sepeda / {safeDurationHours} jam
            </p>
            <p className="text-base font-bold text-primary">{formatRupiah(totalEstimatedAmount)}</p>
          </div>
          {canProceed ? (
            <button
              type="button"
              onClick={handleProceed}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Lanjut bayar <ArrowRight className="h-4 w-4" />
            </button>
          ) : requiresAvailabilityCheck ? (
            <button
              type="button"
              disabled={isChecking || !validation.valid}
              onClick={handleCheckAvailability}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {isChecking ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isCheckCurrent ? "Validasi ulang" : "Cek"}
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              Lanjut bayar <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
