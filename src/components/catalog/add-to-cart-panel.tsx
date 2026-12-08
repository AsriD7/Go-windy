"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { getScheduleKey, useCart, type CartBikeItem } from "@/lib/cart-store";
import { formatRupiah } from "@/lib/format";
import {
  formatLocalDateInput,
  formatMinutesToTime,
  getDefaultSchedule,
  getMaxDurationForStartTime,
  getStartTimeOptions,
  parseTimeToMinutes,
  validateScheduleSelection,
  type ScheduleSelection,
} from "@/lib/schedule";
import type { RentalRulesSummary } from "@/lib/catalog";

interface AddToCartPanelProps {
  bike: CartBikeItem;
  rules: RentalRulesSummary;
  stock: number;
  /** Saat dipakai di dalam bottom sheet: tanpa kartu & tanpa harga/stok duplikat. */
  embedded?: boolean;
}

export function AddToCartPanel({
  bike,
  rules,
  stock,
  embedded = false,
}: AddToCartPanelProps) {
  const router = useRouter();
  const { items, schedule: cartSchedule, addBike, setSchedule } = useCart();

  const [schedule, setLocalSchedule] = useState<ScheduleSelection>(
    () => cartSchedule ?? getDefaultSchedule(rules)
  );
  const [isChecking, setIsChecking] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [conflictReason, setConflictReason] = useState<string | null>(null);
  const [todayDate] = useState(() => formatLocalDateInput(new Date()));

  const isInCart = items.some((item) => item.bikeId === bike.bikeId);

  const startTimeOptions = useMemo(() => getStartTimeOptions(rules), [rules]);
  const maxDuration = useMemo(
    () => getMaxDurationForStartTime(schedule.startTime, rules),
    [schedule.startTime, rules]
  );
  const durationOptions = useMemo(() => {
    const list: number[] = [];
    for (let h = rules.min_rental_hours; h <= maxDuration; h += 1) list.push(h);
    return list.length > 0 ? list : [rules.min_rental_hours];
  }, [maxDuration, rules.min_rental_hours]);

  const validation = useMemo(
    () => validateScheduleSelection(schedule, rules),
    [schedule, rules]
  );

  function updateSchedule(partial: Partial<ScheduleSelection>) {
    const next = { ...schedule, ...partial };
    const nextMax = getMaxDurationForStartTime(next.startTime, rules);
    const rawDuration = Number(next.durationHours);
    next.durationHours = Number.isFinite(rawDuration)
      ? Math.min(nextMax, Math.max(rules.min_rental_hours, Math.floor(rawDuration)))
      : rules.min_rental_hours;
    setLocalSchedule(next);
    setIsAvailable(null);
    setConflictReason(null);
  }

  async function handleCheck() {
    if (!validation.valid || !validation.window) {
      toast.error(validation.error ?? "Jadwal tidak valid.");
      return;
    }
    setIsChecking(true);
    setIsAvailable(null);
    setConflictReason(null);
    try {
      const res = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bikeIds: [bike.bikeId],
          startTime: validation.window.startIso,
          endTime: validation.window.endIso,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        results?: { bikeId: string; isAvailable: boolean; conflictReason: string | null }[];
      };
      if (!res.ok || !data.ok || !data.results?.[0]) {
        toast.error(data.error ?? "Gagal memeriksa ketersediaan.");
        return;
      }
      const r = data.results[0];
      setIsAvailable(r.isAvailable);
      setConflictReason(r.conflictReason);
      if (!r.isAvailable) {
        toast.warning(r.conflictReason ?? "Tidak tersedia pada jam ini.");
      }
    } catch {
      toast.error("Tidak dapat menghubungi server.");
    } finally {
      setIsChecking(false);
    }
  }

  function handleAdd() {
    if (!isAvailable) {
      toast.error("Periksa ketersediaan terlebih dahulu.");
      return;
    }
    const checkedScheduleKey = getScheduleKey(schedule);
    setSchedule(schedule);
    if (!addBike({ ...bike, checkedScheduleKey })) {
      toast.info(`Jadwal ${bike.bikeName} di keranjang diperbarui.`, {
        action: { label: "Buka Keranjang", onClick: () => router.push("/keranjang") },
      });
      return;
    }
    toast.success(`${bike.bikeName} ditambahkan ke keranjang.`, {
      action: { label: "Buka Keranjang", onClick: () => router.push("/keranjang") },
    });
  }

  const endTimeLabel = formatMinutesToTime(
    parseTimeToMinutes(schedule.startTime) + schedule.durationHours * 60
  );
  const total = bike.hourlyRate * schedule.durationHours;

  const availabilityBadge =
    isAvailable === true ? (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Tersedia
      </span>
    ) : isAvailable === false ? (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800">
        <XCircle className="h-3.5 w-3.5" />
        Penuh
      </span>
    ) : null;

  return (
    <aside
      className={
        embedded
          ? "border-t border-border pt-5"
          : "rounded-2xl border border-border bg-card p-5 shadow-[0_4px_24px_-8px_rgba(23,25,23,0.08)] sm:p-6"
      }
    >
      {/* Harga utama & status ketersediaan */}
      {embedded ? (
        availabilityBadge ? (
          <div className="flex justify-end">{availabilityBadge}</div>
        ) : null
      ) : (
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {formatRupiah(bike.hourlyRate)}
            </span>
            <span className="text-sm text-muted-foreground">/ jam</span>
          </div>

          {availabilityBadge ?? (
            <span className="text-xs font-medium text-muted-foreground">
              {stock} unit armada
            </span>
          )}
        </div>
      )}

      {/* Grup input jadwal terpadu */}
      <div className="mt-5 overflow-hidden rounded-xl border border-input bg-background">
        <div className="px-3.5 py-2.5">
          <label
            htmlFor="atc-date"
            className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
          >
            <Calendar className="h-3 w-3" />
            Tanggal Sewa
          </label>
          <input
            id="atc-date"
            type="date"
            min={todayDate}
            value={schedule.date}
            onChange={(e) => updateSchedule({ date: e.target.value })}
            className="mt-1 w-full bg-transparent text-sm font-medium text-foreground focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 divide-x divide-border border-t border-border">
          <div className="px-3.5 py-2.5">
            <label
              htmlFor="atc-time"
              className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              <Clock className="h-3 w-3" />
              Jam Mulai
            </label>
            <select
              id="atc-time"
              value={schedule.startTime}
              onChange={(e) => updateSchedule({ startTime: e.target.value })}
              className="mt-1 w-full cursor-pointer bg-transparent text-sm font-medium text-foreground focus:outline-none"
            >
              {startTimeOptions.map((s) => (
                <option key={s} value={s}>
                  {s} WITA
                </option>
              ))}
            </select>
          </div>

          <div className="px-3.5 py-2.5">
            <label
              htmlFor="atc-duration"
              className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Durasi
            </label>
            <select
              id="atc-duration"
              value={schedule.durationHours}
              onChange={(e) => updateSchedule({ durationHours: Number(e.target.value) })}
              className="mt-1 w-full cursor-pointer bg-transparent text-sm font-medium text-foreground focus:outline-none"
            >
              {durationOptions.map((h) => (
                <option key={h} value={h}>
                  {h} jam
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Pesan validasi / bentrok */}
      {!validation.valid && validation.error ? (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/8 px-3 py-2.5 text-xs text-destructive">
          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{validation.error}</span>
        </div>
      ) : null}

      {isAvailable === false ? (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-900">
          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{conflictReason ?? "Jadwal tidak tersedia. Silakan pilih jam lain."}</span>
        </div>
      ) : null}

      {/* Rincian jadwal & estimasi biaya */}
      <dl className="mt-5 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-2 text-muted-foreground">
          <dt>Waktu sewa</dt>
          <dd className="font-medium tabular-nums text-foreground">
            {schedule.startTime} &ndash; {endTimeLabel} WITA
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 text-muted-foreground">
          <dt>
            {formatRupiah(bike.hourlyRate)} &times; {schedule.durationHours} jam
          </dt>
          <dd className="font-medium tabular-nums text-foreground">
            {formatRupiah(total)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-2 border-t border-border/80 pt-3">
          <dt className="font-semibold text-foreground">Total estimasi</dt>
          <dd className="text-lg font-bold tabular-nums text-primary">
            {formatRupiah(total)}
          </dd>
        </div>
      </dl>

      {/* Tombol aksi utama */}
      <div className="mt-5 space-y-2.5">
        {isAvailable === true ? (
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/92 active:scale-[0.99]"
          >
            <ShoppingBag className="h-4 w-4" />
            {isInCart ? "Perbarui Jadwal di Keranjang" : "Tambah ke Keranjang"}
          </button>
        ) : (
          <button
            type="button"
            disabled={isChecking || !validation.valid}
            onClick={handleCheck}
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/92 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isChecking ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memeriksa Slot...
              </>
            ) : (
              "Cek Ketersediaan"
            )}
          </button>
        )}

        {isInCart ? (
          <Link
            href="/keranjang"
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/50 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            Lanjut ke Keranjang
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : null}
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary/70" />
        Unit ditahan {rules.hold_minutes} menit saat lanjut ke pembayaran
      </p>
    </aside>
  );
}
