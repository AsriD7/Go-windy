"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bike,
  Building2,
  Calendar,
  Clock,
  Info,
  Loader2,
  Lock,
  QrCode,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import type { CreateBookingApiResponse } from "@/app/api/bookings/route";
import type { RentalRulesSummary } from "@/lib/catalog";
import { useCart } from "@/lib/cart-store";
import { formatRupiah } from "@/lib/format";
import {
  formatReadableDate,
  formatTimeRange,
  validateScheduleSelection,
} from "@/lib/schedule";
import type { PaymentMethod } from "@/types/database";

interface CheckoutCustomerInfo {
  fullName: string;
  email: string;
  phone: string | null;
}

interface CheckoutWorkspaceProps {
  customer: CheckoutCustomerInfo;
  paymentMethods: PaymentMethod[];
  rules: RentalRulesSummary;
  isPreviewMode: boolean;
}

export function CheckoutWorkspace({
  customer,
  paymentMethods,
  rules,
  isPreviewMode,
}: CheckoutWorkspaceProps) {
  const router = useRouter();
  const { items, schedule, clearCart } = useCart();

  const qrisMethods = useMemo(
    () => paymentMethods.filter((method) => method.type === "qris"),
    [paymentMethods]
  );
  const bankMethods = useMemo(
    () => paymentMethods.filter((method) => method.type === "bank_transfer"),
    [paymentMethods]
  );
  const [selectedMethodId, setSelectedMethodId] = useState<string>(
    paymentMethods[0]?.id ?? ""
  );
  const selectedMethod = useMemo(
    () => paymentMethods.find((method) => method.id === selectedMethodId) ?? null,
    [paymentMethods, selectedMethodId]
  );
  const activePaymentType = selectedMethod?.type ?? paymentMethods[0]?.type ?? "qris";
  const [agreedToPolicy, setAgreedToPolicy] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [conflictBikeIds, setConflictBikeIds] = useState<string[]>([]);

  const scheduleValidation = useMemo(() => {
    if (!schedule) {
      return {
        valid: false,
        error:
          "Jadwal sewa belum dipilih. Atur jadwal di halaman keranjang terlebih dahulu.",
      };
    }
    return validateScheduleSelection(schedule, rules);
  }, [schedule, rules]);

  const durationHours =
    schedule && Number.isFinite(Number(schedule.durationHours))
      ? Number(schedule.durationHours)
      : 0;
  const totalHourlyRate = useMemo(
    () =>
      items.reduce((sum, item) => {
        const rate = Number(item.hourlyRate);
        return sum + (Number.isFinite(rate) ? rate : 0);
      }, 0),
    [items]
  );
  const totalAmount = totalHourlyRate * durationHours;
  const conflictSet = useMemo(() => new Set(conflictBikeIds), [conflictBikeIds]);

  async function handleConfirmBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setConflictBikeIds([]);

    if (items.length === 0) {
      setSubmitError("Keranjang masih kosong.");
      return;
    }

    if (!schedule || !scheduleValidation.valid || !scheduleValidation.window) {
      setSubmitError(
        scheduleValidation.error ??
          "Jadwal sewa belum valid. Kembali ke keranjang."
      );
      return;
    }

    if (!selectedMethodId) {
      setSubmitError("Pilih metode pembayaran terlebih dahulu.");
      return;
    }

    if (!agreedToPolicy) {
      setSubmitError(
        "Centang persetujuan ketentuan sewa dan pembatalan terlebih dahulu."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bikeIds: items.map((item) => item.bikeId),
          startTime: scheduleValidation.window.startIso,
          endTime: scheduleValidation.window.endIso,
          paymentMethodId: selectedMethodId,
          notes: null,
        }),
      });

      const data = (await response.json()) as
        | CreateBookingApiResponse
        | {
            ok: false;
            error?: string;
            message?: string;
            conflictBikeIds?: string[];
          };

      if (!response.ok || !data.ok) {
        const message =
          "message" in data && data.message
            ? data.message
            : "Gagal membuat pesanan. Silakan coba lagi.";
        setSubmitError(message);
        if ("conflictBikeIds" in data && Array.isArray(data.conflictBikeIds)) {
          setConflictBikeIds(data.conflictBikeIds);
        }
        toast.error(message);
        return;
      }

      clearCart();
      toast.success(
        `Pesanan ${data.bookingCode} dibuat. Selesaikan pembayaran dalam ${rules.hold_minutes} menit.`
      );
      router.push(`/bookings/${data.bookingId}`);
    } catch {
      const message =
        "Tidak dapat menghubungi server untuk membuat pesanan. Coba lagi.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleRemoveConflictingUnits() {
    if (conflictBikeIds.length === 0) return;
    setConflictBikeIds([]);
    setSubmitError(null);
    toast.info("Unit yang bentrok telah dihapus. Cek ulang jadwal di keranjang.");
    router.push("/keranjang");
  }

  if (items.length === 0) {
    return (
      <section className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
          <ShoppingBag className="h-7 w-7" />
        </span>
        <h2 className="mt-5 font-display text-xl font-semibold text-foreground">
          Belum ada unit di keranjang
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Pilih sepeda dan atur jadwal sewa terlebih dahulu.
        </p>
        <Link
          href="/katalog"
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Bike className="h-4 w-4" />
          Buka Katalog
        </Link>
      </section>
    );
  }

  if (!schedule || !scheduleValidation.valid) {
    return (
      <section className="rounded-3xl border border-amber-500/30 bg-card p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700">
            <Calendar className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">
              Jadwal perlu dikonfirmasi ulang
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {scheduleValidation.error ??
                "Kembali ke keranjang untuk mengatur jadwal dan mengecek ketersediaan."}
            </p>
            <Link
              href="/keranjang"
              className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Keranjang
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const canSubmit =
    !isSubmitting && Boolean(selectedMethodId) && agreedToPolicy && !isPreviewMode;

  return (
    <form onSubmit={handleConfirmBooking} className="space-y-6 pb-28 md:pb-0">
      <div className="hidden space-y-3 md:block">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="text-muted-foreground">01 Jadwal</span>
          <span className="text-muted-foreground/50">-</span>
          <span className="text-primary">02 Ringkasan</span>
          <span className="text-muted-foreground/50">-</span>
          <span className="text-muted-foreground">03 Bayar</span>
        </div>

        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Siap untuk berangkat?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pastikan detail pesanan sudah sesuai.
          </p>
        </div>
      </div>

      {isPreviewMode ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-900"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Mode pratinjau aktif: penyimpanan pesanan memerlukan konfigurasi
            Supabase di <code className="font-mono">.env.local</code>.
          </p>
        </div>
      ) : null}

      {submitError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Pesanan belum dapat diproses</p>
              <p className="mt-0.5 text-xs leading-relaxed">{submitError}</p>
            </div>
          </div>
          {conflictBikeIds.length > 0 ? (
            <button
              type="button"
              onClick={handleRemoveConflictingUnits}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-destructive px-3.5 text-xs font-semibold text-destructive-foreground transition-opacity hover:opacity-90"
            >
              Kembali ke keranjang ({conflictBikeIds.length} bentrok)
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Satu ringkasan pesanan terpadu: jadwal, unit, dan total */}
      <section className="overflow-hidden rounded-2xl border border-border/80 bg-card">
        <div className="border-b border-border/70 px-5 py-4">
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Jadwal penyewaan
          </p>
          <p className="mt-1 font-display text-lg font-semibold text-foreground sm:text-xl">
            {formatReadableDate(schedule.date)}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {formatTimeRange(schedule.startTime, durationHours)} &middot; {durationHours} jam
          </p>
        </div>

        <div className="px-5 py-4">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {items.length} unit sepeda
          </p>
          <ul className="mt-2 divide-y divide-border/60">
            {items.map((item) => {
              const isConflicting = conflictSet.has(item.bikeId);
              return (
                <li
                  key={item.bikeId}
                  className={`flex items-center justify-between gap-3 py-3 first:pt-2 last:pb-1 ${
                    isConflicting ? "text-destructive" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.bikeName}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.categoryName} &middot; {formatRupiah(item.hourlyRate)} &times; {durationHours} jam
                      {isConflicting ? (
                        <span className="ml-1.5 font-semibold text-destructive">
                          &middot; Bentrok
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-foreground">
                    {formatRupiah(item.hourlyRate * durationHours)}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/70 bg-secondary/25 px-5 py-3.5">
          <span className="text-sm font-medium text-muted-foreground">
            Total pembayaran
          </span>
          <span className="font-display text-xl font-bold text-primary">
            {formatRupiah(totalAmount)}
          </span>
        </div>
      </section>

      {/* Metode pembayaran tanpa card pembungkus */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Metode pembayaran
          </h3>
          <span className="text-[11px] text-muted-foreground">
            Verifikasi manual admin
          </span>
        </div>

        {paymentMethods.length > 0 ? (
          <div className="space-y-2.5">
            {qrisMethods.length > 0 && bankMethods.length > 0 ? (
              <div
                role="tablist"
                aria-label="Jenis metode pembayaran"
                className="grid grid-cols-2 gap-1 rounded-xl border border-border/80 bg-secondary/50 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activePaymentType === "qris"}
                  onClick={() => {
                    if (qrisMethods[0]) setSelectedMethodId(qrisMethods[0].id);
                  }}
                  className={`flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-all ${
                    activePaymentType === "qris"
                      ? "bg-card text-primary shadow-xs ring-1 ring-border/70"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <QrCode className="h-4 w-4 shrink-0" />
                  <span>QRIS</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activePaymentType === "bank_transfer"}
                  onClick={() => {
                    if (bankMethods[0]) setSelectedMethodId(bankMethods[0].id);
                  }}
                  className={`flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-all ${
                    activePaymentType === "bank_transfer"
                      ? "bg-card text-primary shadow-xs ring-1 ring-border/70"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Building2 className="h-4 w-4 shrink-0" />
                  <span>Transfer Bank</span>
                </button>
              </div>
            ) : null}

            {/* Pilihan spesifik jika ada lebih dari 1 opsi di tipe aktif (misal beberapa bank) */}
            {(activePaymentType === "qris" ? qrisMethods : bankMethods).length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {(activePaymentType === "qris" ? qrisMethods : bankMethods).map(
                  (method) => {
                    const isSelected = method.id === selectedMethodId;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setSelectedMethodId(method.id)}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        }`}
                      >
                        {method.name}
                      </button>
                    );
                  }
                )}
              </div>
            ) : selectedMethod ? (
              <p className="text-xs text-muted-foreground">
                Saluran aktif:{" "}
                <span className="font-medium text-foreground">
                  {selectedMethod.name}
                </span>
              </p>
            ) : null}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
            Belum ada metode pembayaran aktif.
          </p>
        )}

        <p className="text-xs text-muted-foreground">
          Pemesan: <span className="font-medium text-foreground">{customer.fullName || customer.email}</span>
        </p>
      </section>

      {/* Persetujuan & info hold menyatu tanpa card tambahan */}
      <div className="space-y-3 border-t border-border/70 pt-4">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>
            Unit dikunci sementara selama <strong className="text-foreground">{rules.hold_minutes} menit</strong> untuk pembayaran.
          </span>
        </p>

        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-foreground">
          <input
            type="checkbox"
            checked={agreedToPolicy}
            onChange={(event) => setAgreedToPolicy(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
          />
          <span>
            Saya menyetujui ketentuan sewa dan memahami batas waktu pembayaran.
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        className="hidden h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 md:inline-flex"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Membuat pesanan...
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            Buat pesanan dan kunci unit
          </>
        )}
      </button>

      <div
        className="fixed inset-x-0 z-30 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-md md:hidden"
        style={{ bottom: "calc(4rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Total</p>
            <p className="text-base font-bold text-primary">
              {formatRupiah(totalAmount)}
            </p>
          </div>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Bayar
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </form>
  );
}
