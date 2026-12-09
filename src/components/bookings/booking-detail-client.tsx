"use client";

/* eslint-disable @next/next/no-img-element -- menampilkan gambar dinamis (QRIS admin, signed URL bukti bayar, dan blob: pratinjau lokal). */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bike,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  QrCode,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { HoldCountdown } from "@/components/bookings/hold-countdown";
import { RentalCountdown } from "@/components/bookings/rental-countdown";
import { CustomerFeedbackSection } from "@/components/feedback/customer-feedback-section";
import { ImagePreviewModal } from "@/components/ui/image-preview-modal";
import {
  BOOKING_STATUS_META,
  PAYMENT_STATUS_META,
  RENTAL_STATUS_META,
  formatBookingDate,
  formatBookingDateTime,
  formatBookingTimeRange,
  isActiveRentalStatus,
} from "@/lib/booking-status";
import type { BookingWithDetails } from "@/lib/bookings";
import { formatRupiah } from "@/lib/format";
import { compressImageToWebp } from "@/lib/image-compress";
import { getLocationMapsHref } from "@/lib/location-helpers";
import { cn } from "@/lib/utils";
import { buildAdminWhatsAppUrl } from "@/lib/whatsapp";
import type { CustomerFeedback, Location } from "@/types/database";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
];

interface BookingDetailClientProps {
  booking: BookingWithDetails;
  cancelWindowMinutes: number;
  rentalPolicy: string;
  refundPolicy: string;
  adminWhatsapp?: string | null;
  pickupLocation?: Location | null;
  feedback?: CustomerFeedback | null;
  embedded?: boolean;
  onMutated?: () => void;
}

function isPdfPath(pathOrUrl: string | null | undefined): boolean {
  if (!pathOrUrl) return false;
  return pathOrUrl.toLowerCase().split("?")[0].endsWith(".pdf");
}

function subscribeToTime(onChange: () => void): () => void {
  const id = window.setInterval(onChange, 1000);
  return () => window.clearInterval(id);
}

function getTimeSnapshot(): number {
  return Math.floor(Date.now() / 1000) * 1000;
}

function getServerTimeSnapshot(): number {
  return 0;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BookingDetailClient({
  booking,
  cancelWindowMinutes,
  rentalPolicy,
  refundPolicy,
  adminWhatsapp = null,
  pickupLocation = null,
  feedback = null,
  embedded = false,
  onMutated,
}: BookingDetailClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [holdExpiredLocally, setHoldExpiredLocally] = useState(false);
  const nowMs = useSyncExternalStore(
    subscribeToTime,
    getTimeSnapshot,
    getServerTimeSnapshot
  );
  const previewUrlRef = useRef<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [paymentNotes, setPaymentNotes] = useState<string>(
    booking.payment?.notes ?? ""
  );
  const [isUploading, setIsUploading] = useState(false);
  const [showReuploadForm, setShowReuploadForm] = useState(false);
  const [uploadedProofUrl, setUploadedProofUrl] = useState<string | null>(
    booking.payment?.proof_signed_url ?? null
  );
  const [uploadedProofPath, setUploadedProofPath] = useState<string | null>(
    booking.payment?.proof_url ?? null
  );

  const [showCancelPanel, setShowCancelPanel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [showPolicies, setShowPolicies] = useState(false);
  const [previewImage, setPreviewImage] = useState<{
    src: string;
    alt: string;
    title?: string;
  } | null>(null);

  const displayProofUrl =
    uploadedProofUrl ?? booking.payment?.proof_signed_url ?? null;
  const displayProofPath =
    uploadedProofPath ?? booking.payment?.proof_url ?? null;

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const bookingMeta = BOOKING_STATUS_META[booking.booking_status];
  const paymentMeta = PAYMENT_STATUS_META[booking.payment_status];
  const rentalMeta = RENTAL_STATUS_META[booking.rental_status];
  const paymentMethod = booking.payment?.payment_method ?? null;

  const isPendingPayment = booking.booking_status === "pending_payment";
  const isPendingVerification =
    booking.booking_status === "pending_verification";
  const isConfirmed = booking.booking_status === "confirmed";
  const isActiveRental =
    isConfirmed && isActiveRentalStatus(booking.rental_status);
  const isClosed =
    booking.booking_status === "cancelled" ||
    booking.booking_status === "expired" ||
    booking.booking_status === "rejected";

  // Instruksi & unggah pembayaran hanya relevan sebelum pesanan dikonfirmasi.
  const showPaymentActionCard = isPendingPayment || isPendingVerification;
  const canUploadProof =
    (isPendingPayment && !holdExpiredLocally) || isPendingVerification;
  const shouldRenderUploadForm =
    canUploadProof && (isPendingPayment || showReuploadForm || !displayProofUrl);

  // Satu badge status utama agar header tetap bersih.
  const primaryBadge = isConfirmed
    ? {
        label: rentalMeta.label,
        className: rentalMeta.badgeClassName,
      }
    : {
        label: bookingMeta.label,
        className: bookingMeta.badgeClassName,
      };

  const cancelEligibility = useMemo(() => {
    if (isClosed) {
      return { allowed: false, reason: "Pesanan sudah tidak aktif." };
    }
    if (booking.rental_status !== "not_picked_up") {
      return {
        allowed: false,
        reason: "Sepeda sudah diambil atau penyewaan sedang berlangsung.",
      };
    }
    // Untuk pesanan terkonfirmasi (sudah dibayar & diverifikasi admin), jendela
    // pembatalan dihitung dari waktu verifikasi pembayaran, bukan dari waktu
    // pesanan dibuat. Ini sejalan dengan RPC cancel_customer_booking.
    const windowStartIso =
      booking.booking_status === "confirmed" && booking.payment?.verified_at
        ? booking.payment.verified_at
        : booking.created_at;
    const windowStartMs = new Date(windowStartIso).getTime();
    const deadlineMs = windowStartMs + cancelWindowMinutes * 60 * 1000;
    if (nowMs > 0 && nowMs > deadlineMs) {
      const basis =
        booking.booking_status === "confirmed" && booking.payment?.verified_at
          ? "sejak pembayaran diverifikasi"
          : "sejak pesanan dibuat";
      return {
        allowed: false,
        reason: `Batas pembatalan mandiri (${cancelWindowMinutes} menit ${basis}) telah lewat.`,
      };
    }

    return { allowed: true, reason: null };
  }, [
    booking.created_at,
    booking.booking_status,
    booking.payment?.verified_at,
    booking.rental_status,
    cancelWindowMinutes,
    isClosed,
    nowMs,
  ]);

  async function copyValue(key: string, value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      toast.success(`${label} berhasil disalin.`);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      toast.error("Gagal menyalin ke clipboard.");
    }
  }

  async function handleDownloadQris(url: string, label: string) {
    const safeName = `${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${booking.booking_code}.webp`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Fetch failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
      toast.success("Gambar QRIS berhasil diunduh.");
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
      toast.info("QRIS dibuka di tab baru untuk disimpan.");
    }
  }

  function clearPreviewUrl() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setLocalPreviewUrl(null);
  }

  async function handleFileChange(file: File | null) {
    clearPreviewUrl();
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ACCEPTED_TYPES.includes(file.type.toLowerCase())) {
      toast.error("Format berkas harus JPG, PNG, WebP, atau PDF.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const processedFile = file.type.startsWith("image/")
      ? await compressImageToWebp(file, {
          maxDimension: 1400,
          quality: 0.82,
        })
      : file;

    if (processedFile.size > MAX_FILE_SIZE_BYTES) {
      toast.error("Ukuran berkas maksimal 5 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setSelectedFile(processedFile);
    if (processedFile.type.startsWith("image/")) {
      const objectUrl = URL.createObjectURL(processedFile);
      previewUrlRef.current = objectUrl;
      setLocalPreviewUrl(objectUrl);
    }
  }

  async function handleUploadProof(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Pilih file bukti pembayaran terlebih dahulu.");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (paymentNotes.trim()) {
        formData.append("notes", paymentNotes.trim());
      }

      const response = await fetch(
        `/api/bookings/${booking.id}/payment-proof`,
        {
          method: "POST",
          body: formData,
        }
      );

      const payload = (await response.json()) as {
        ok?: boolean;
        message?: string;
        signedUrl?: string | null;
        proofPath?: string | null;
      };

      if (!response.ok || !payload.ok) {
        toast.error(payload.message ?? "Gagal mengunggah bukti pembayaran.");
        if (response.status === 409) {
          setHoldExpiredLocally(true);
          router.refresh();
          onMutated?.();
        }
        return;
      }

      toast.success(
        "Bukti pembayaran berhasil dikirim. Menunggu verifikasi admin."
      );
      if (payload.signedUrl) {
        setUploadedProofUrl(payload.signedUrl);
      }
      if (payload.proofPath) {
        setUploadedProofPath(payload.proofPath);
      }
      setSelectedFile(null);
      setShowReuploadForm(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      router.refresh();
      onMutated?.();
    } catch {
      toast.error("Terjadi kesalahan jaringan saat mengunggah bukti bayar.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleCancelBooking() {
    setIsCancelling(true);
    try {
      const response = await fetch(`/api/bookings/${booking.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: cancelReason.trim() || null,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        message?: string;
      };

      if (!response.ok || !payload.ok) {
        toast.error(payload.message ?? "Gagal membatalkan pesanan.");
        return;
      }

      toast.success("Pesanan berhasil dibatalkan.");
      setShowCancelPanel(false);
      router.refresh();
      onMutated?.();
    } catch {
      toast.error("Terjadi kesalahan jaringan saat membatalkan pesanan.");
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header ringkas & status utama */}
      <section className="space-y-4">
        {embedded ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                  primaryBadge.className
                )}
              >
                {primaryBadge.label}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatBookingDateTime(booking.created_at)}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                copyValue("booking_code", booking.booking_code, "Kode pesanan")
              }
              aria-label="Salin kode pesanan"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border/80 bg-card px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {copiedField === "booking_code" ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  Disalin
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Salin kode
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {booking.booking_code}
                </h1>
                <button
                  type="button"
                  onClick={() =>
                    copyValue("booking_code", booking.booking_code, "Kode pesanan")
                  }
                  aria-label="Salin kode pesanan"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border/80 bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {copiedField === "booking_code" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Salin
                    </>
                  )}
                </button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Dibuat {formatBookingDateTime(booking.created_at)}
              </p>
            </div>

            <span
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold",
                primaryBadge.className
              )}
            >
              {primaryBadge.label}
            </span>
          </div>
        )}

        {/* Hanya tampilkan 1 banner status kontekstual sesuai fase pesanan */}
        {isPendingPayment && booking.hold_expires_at && (
          <HoldCountdown
            expiresAt={booking.hold_expires_at}
            onExpired={() => {
              setHoldExpiredLocally(true);
              router.refresh();
              onMutated?.();
            }}
          />
        )}

        {isActiveRental && (
          <RentalCountdown
            bookingId={booking.id}
            bookingCode={booking.booking_code}
            startTime={booking.start_time}
            endTime={booking.end_time}
            rentalStatus={booking.rental_status}
            variant="hero"
            enableToastAlerts
          />
        )}

        {isConfirmed && !isActiveRental && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-600/20 bg-emerald-500/8 px-4 py-3.5 text-sm text-emerald-950 dark:text-emerald-100">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                {booking.rental_status === "completed" ? (
                  "Penyewaan selesai"
                ) : (
                  <>Pembayaran terkonfirmasi &mdash; siap diambil</>
                )}
              </p>
              <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">
                {booking.rental_status === "completed"
                  ? booking.returned_at
                    ? `Sepeda dikembalikan pada ${formatBookingDateTime(booking.returned_at)}.`
                    : "Terima kasih telah menyewa sepeda di Go.Windy."
                  : `Tunjukkan kode ${booking.booking_code} kepada petugas saat mengambil sepeda.`}
              </p>
            </div>
          </div>
        )}

        {booking.booking_status === "rejected" && (
          <div className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/8 px-4 py-3.5 text-sm text-destructive">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Pembayaran ditolak</p>
              <p className="mt-0.5 text-xs opacity-90">
                {booking.payment?.rejection_reason ||
                  "Pembayaran tidak dapat diverifikasi. Silakan buat pesanan baru."}
              </p>
            </div>
          </div>
        )}

        {booking.booking_status === "cancelled" && (
          <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted/50 px-4 py-3.5 text-sm text-muted-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold text-foreground">
                Pesanan dibatalkan
                {booking.cancelled_at
                  ? ` pada ${formatBookingDateTime(booking.cancelled_at)}`
                  : ""}
              </p>
              {booking.cancellation_reason && (
                <p className="mt-0.5 text-xs">
                  Alasan: {booking.cancellation_reason}
                </p>
              )}
            </div>
          </div>
        )}

        {booking.booking_status === "expired" && (
          <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted/50 px-4 py-3.5 text-sm text-muted-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold text-foreground">
                Batas waktu pembayaran berakhir
              </p>
              <p className="mt-0.5 text-xs">
                Unit telah dilepas kembali ke katalog.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Kartu Pembayaran: hanya tampil saat menunggu bayar / menunggu verifikasi */}
      {showPaymentActionCard && (
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              {paymentMethod?.type === "qris" ? (
                <QrCode className="h-4 w-4 text-primary" />
              ) : (
                <CreditCard className="h-4 w-4 text-primary" />
              )}
              {isPendingVerification
                ? "Verifikasi Pembayaran"
                : "Pembayaran"}
            </h2>
            <span className="text-sm font-bold tabular-nums text-primary">
              {formatRupiah(booking.total_amount)}
            </span>
          </div>

          {/* Instruksi transfer / QRIS hanya tampil saat belum bayar */}
          {isPendingPayment && paymentMethod && (
            <div className="mt-4 space-y-4 border-t border-border/70 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Metode
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {paymentMethod.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyValue(
                      "amount",
                      String(booking.total_amount),
                      "Nominal pembayaran"
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
                >
                  {copiedField === "amount" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Salin Nominal
                    </>
                  )}
                </button>
              </div>

              {paymentMethod.type === "bank_transfer" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-secondary/30 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">
                      Nomor rekening
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold tracking-wide text-foreground">
                      {paymentMethod.account_number ?? "-"}
                    </p>
                    {paymentMethod.account_holder && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        a.n. {paymentMethod.account_holder}
                      </p>
                    )}
                  </div>
                  {paymentMethod.account_number && (
                    <button
                      type="button"
                      onClick={() =>
                        copyValue(
                          "account_number",
                          paymentMethod.account_number!,
                          "Nomor rekening"
                        )
                      }
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
                    >
                      {copiedField === "account_number" ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Disalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Salin Rekening
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              {paymentMethod.type === "qris" && (
                <div className="flex flex-col items-center rounded-xl border border-border/80 bg-secondary/20 p-4 text-center">
                  {paymentMethod.qris_image_url ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            src: paymentMethod.qris_image_url!,
                            alt: `QRIS ${paymentMethod.name}`,
                            title: `QRIS ${paymentMethod.name}`,
                          })
                        }
                        className="group relative cursor-zoom-in rounded-xl bg-white p-2 shadow-xs ring-1 ring-border/70 focus:outline-none"
                        aria-label={`Perbesar QRIS ${paymentMethod.name}`}
                      >
                        <img
                          src={paymentMethod.qris_image_url}
                          alt={`QRIS ${paymentMethod.name}`}
                          className="max-h-56 w-auto rounded-lg object-contain transition-opacity group-hover:opacity-90"
                        />
                      </button>
                      {paymentMethod.account_holder && (
                        <p className="mt-2.5 text-xs font-semibold text-foreground">
                          {paymentMethod.account_holder}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadQris(
                              paymentMethod.qris_image_url!,
                              paymentMethod.name
                            )
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Unduh QRIS
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: paymentMethod.qris_image_url!,
                              alt: `QRIS ${paymentMethod.name}`,
                              title: `QRIS ${paymentMethod.name}`,
                            })
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Perbesar
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-40 w-40 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background p-3 text-muted-foreground">
                      <QrCode className="h-10 w-10 text-primary/70" />
                      <p className="mt-2 text-xs">
                        QRIS belum diunggah admin.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {paymentMethod.instructions && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {paymentMethod.instructions}
                </p>
              )}
            </div>
          )}

          {isPendingVerification && (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Bukti pembayaran Anda sedang dicek oleh admin. Status akan otomatis diperbarui setelah dikonfirmasi.
            </p>
          )}

          {/* Pratinjau ringkas bukti bayar yang sudah diunggah */}
          {displayProofUrl && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-secondary/30 p-3">
              <div className="flex min-w-0 items-center gap-3">
                {isPdfPath(displayProofPath) ? (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-5 w-5" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewImage({
                        src: displayProofUrl,
                        alt: "Bukti pembayaran",
                        title: "Bukti Pembayaran",
                      })
                    }
                    className="group relative h-11 w-11 shrink-0 cursor-zoom-in overflow-hidden rounded-lg border border-border focus:outline-none"
                    aria-label="Pratinjau bukti pembayaran"
                  >
                    <img
                      src={displayProofUrl}
                      alt="Bukti pembayaran"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </button>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    Bukti pembayaran terunggah
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {booking.payment?.uploaded_at
                      ? formatBookingDateTime(booking.payment.uploaded_at)
                      : paymentMethod?.name ?? "Tersimpan"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {isPdfPath(displayProofPath) ? (
                  <a
                    href={displayProofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-secondary"
                  >
                    Lihat
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewImage({
                        src: displayProofUrl,
                        alt: "Bukti pembayaran",
                        title: "Bukti Pembayaran",
                      })
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-secondary"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Lihat
                  </button>
                )}
                {isPendingVerification && (
                  <button
                    type="button"
                    onClick={() => setShowReuploadForm((prev) => !prev)}
                    className="inline-flex h-8 items-center rounded-lg px-2 text-xs font-medium text-primary hover:bg-primary/10"
                  >
                    {showReuploadForm ? "Batal" : "Ganti"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Form unggah bukti bayar */}
          {shouldRenderUploadForm && (
            <form onSubmit={handleUploadProof} className="mt-4 space-y-3">
              <div className="border-t border-border/60 pt-4">
                <label
                  htmlFor="payment-proof-input"
                  className="block text-xs font-semibold text-foreground"
                >
                  {displayProofUrl
                    ? "Unggah Bukti Pembayaran Baru"
                    : "Unggah Bukti Pembayaran"}
                </label>

                <input
                  ref={fileInputRef}
                  id="payment-proof-input"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) =>
                    handleFileChange(e.target.files?.[0] ?? null)
                  }
                  className="sr-only"
                />

                {!selectedFile ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 flex w-full items-center justify-center gap-2.5 rounded-xl border border-dashed border-border bg-secondary/20 px-4 py-5 text-center transition-colors hover:border-primary/50 hover:bg-secondary/40"
                  >
                    <Upload className="h-4 w-4 text-primary" />
                    <span className="text-xs font-medium text-foreground">
                      Pilih foto / PDF bukti bayar (maks. 5 MB)
                    </span>
                  </button>
                ) : (
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {localPreviewUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: localPreviewUrl,
                              alt: "Pratinjau bukti bayar",
                              title: selectedFile.name,
                            })
                          }
                          className="group relative h-12 w-12 shrink-0 cursor-zoom-in overflow-hidden rounded-lg border border-border focus:outline-none"
                          aria-label="Perbesar pratinjau bukti bayar"
                        >
                          <img
                            src={localPreviewUrl}
                            alt="Pratinjau bukti bayar"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        </button>
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
                          <FileText className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-foreground">
                          {selectedFile.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatFileSize(selectedFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        clearPreviewUrl();
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      aria-label="Hapus berkas terpilih"
                      className="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <input
                id="payment-notes"
                type="text"
                maxLength={300}
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                placeholder="Catatan pembayaran (opsional, mis. a.n. pengirim)"
                className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />

              <button
                type="submit"
                disabled={!selectedFile || isUploading}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mengunggah...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Kirim Bukti Pembayaran
                  </>
                )}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Satu kartu ringkasan pesanan terpadu (Jadwal + Sepeda + Rincian Bayar) */}
      <section className="divide-y divide-border/60 rounded-2xl border border-border bg-card">
        {/* Jadwal */}
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Jadwal Sewa
            </h2>
            <span className="text-xs font-medium text-muted-foreground">
              {booking.duration_hours} jam
            </span>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 text-sm text-foreground">
              <Calendar className="h-4 w-4 shrink-0 text-primary" />
              <span className="font-medium">
                {formatBookingDate(booking.start_time)}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-foreground">
              <Clock className="h-4 w-4 shrink-0 text-primary" />
              <span className="font-medium">
                {formatBookingTimeRange(booking.start_time, booking.end_time)}
              </span>
            </div>
          </div>

          {booking.picked_up_at && (
            <p className="mt-2.5 text-xs text-muted-foreground">
              Diambil {formatBookingDateTime(booking.picked_up_at)}
              {booking.returned_at ? (
                <>
                  {" "}&bull; Dikembalikan{" "}
                  {formatBookingDateTime(booking.returned_at)}
                </>
              ) : null}
            </p>
          )}

          {booking.notes && (
            <p className="mt-3 rounded-xl bg-secondary/45 px-3 py-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Catatan:</span>{" "}
              {booking.notes}
            </p>
          )}
        </div>

        {/* Titik Hub Pengambilan & Pengembalian (muncul setelah terkonfirmasi) */}
        {isConfirmed && pickupLocation && (() => {
          const mapsHref = getLocationMapsHref(pickupLocation);
          return (
            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Lokasi Ambil &amp; Kembali
                </h2>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {pickupLocation.operating_hours}
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {pickupLocation.name}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {/*
                      {pickupLocation.area ? `${pickupLocation.area} - ` : ""}â€”
                      */}{pickupLocation.area ? `${pickupLocation.area} - ` : ""}{pickupLocation.address}
                    </p>
                    {pickupLocation.landmark && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Patokan: {pickupLocation.landmark}
                      </p>
                    )}
                  </div>
                </div>

                {mapsHref && (
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
                  >
                    Buka Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          );
        })()}

        {/* Daftar Unit Sepeda */}
        <div className="p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Sepeda ({booking.items.length})
          </h2>

          <ul className="mt-3 space-y-3">
            {booking.items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-medium text-foreground">
                      {item.bike_name}
                    </p>
                    {item.unit_code ? (
                      <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                        {item.unit_code}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatRupiah(item.hourly_rate)}/jam &times;{" "}
                    {booking.duration_hours} jam
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                  {formatRupiah(item.subtotal)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Total & Ringkasan Pembayaran */}
        <div className="p-5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm font-medium text-muted-foreground">
              Total Pembayaran
            </span>
            <span className="text-lg font-bold tabular-nums text-foreground">
              {formatRupiah(booking.total_amount)}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {paymentMethod?.name ?? "Pembayaran"} &bull; {paymentMeta.label}
            </span>

            {!showPaymentActionCard && displayProofUrl && (
              isPdfPath(displayProofPath) ? (
                <a
                  href={displayProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Lihat bukti bayar
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewImage({
                      src: displayProofUrl,
                      alt: "Bukti pembayaran",
                      title: "Bukti Pembayaran",
                    })
                  }
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Lihat bukti bayar
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Aksi & Ketentuan Sekunder (ringkas, tidak memenuhi layar) */}
      <div className="space-y-3">
        {(() => {
          const waUrl = buildAdminWhatsAppUrl(
            adminWhatsapp,
            `Halo Admin Go.Windy, saya butuh bantuan terkait pesanan ${booking.booking_code}.`
          );
          if (!waUrl) return null;
          return (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/15 dark:text-emerald-400"
            >
              <MessageCircle className="h-4 w-4" />
              Hubungi Admin via WhatsApp
            </a>
          );
        })()}

        {isClosed && (
          <Link
            href="/katalog"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Bike className="h-4 w-4" />
            Buat Pesanan Baru
          </Link>
        )}

        {/* Keluhan & Ulasan Pesanan */}
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Keluhan &amp; Ulasan Pesanan
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Ada kendala dengan sepeda atau layanan pada pesanan ini? Sampaikan langsung ke tim kami.
          </p>
          <div className="mt-3">
            <CustomerFeedbackSection
              initialFeedbacks={
                feedback
                  ? [{ ...feedback, booking_code: booking.booking_code }]
                  : []
              }
              bookingId={booking.id}
              bookingCode={booking.booking_code}
              compact
            />
          </div>
        </section>

        {/* Accordion Ketentuan Sewa */}
        <div className="rounded-2xl border border-border/80 bg-card/60">
          <button
            type="button"
            onClick={() => setShowPolicies((prev) => !prev)}
            aria-expanded={showPolicies}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>Ketentuan sewa &amp; kebijakan pembatalan</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                showPolicies && "rotate-180"
              )}
            />
          </button>
          {showPolicies && (
            <div className="space-y-3 border-t border-border/60 px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
              <div>
                <p className="font-semibold text-foreground">Ketentuan Sewa</p>
                <p className="mt-1 whitespace-pre-line">{rentalPolicy}</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  Kebijakan Pembatalan
                </p>
                <p className="mt-1 whitespace-pre-line">{refundPolicy}</p>
              </div>
            </div>
          )}
        </div>

        {/* Pembatalan mandiri: hanya tampil jika memang masih diizinkan */}
        {cancelEligibility.allowed && (
          <div>
            {!showCancelPanel ? (
              <div className="flex items-center justify-between px-1 pt-1">
                <span className="text-xs text-muted-foreground">
                  Pembatalan mandiri tersedia {cancelWindowMinutes} menit sejak
                  pemesanan
                </span>
                <button
                  type="button"
                  onClick={() => setShowCancelPanel(true)}
                  className="text-xs font-semibold text-destructive hover:underline"
                >
                  Batalkan pesanan
                </button>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-destructive">
                    Konfirmasi Pembatalan
                  </p>
                  <button
                    type="button"
                    disabled={isCancelling}
                    onClick={() => setShowCancelPanel(false)}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    Tutup
                  </button>
                </div>
                <textarea
                  id="cancel-reason"
                  rows={2}
                  maxLength={300}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Alasan pembatalan (opsional)"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-destructive focus:ring-2 focus:ring-destructive/20 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleCancelBooking}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-destructive px-4 text-xs font-semibold text-white transition-colors hover:bg-destructive/90 disabled:opacity-60"
                >
                  {isCancelling ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Membatalkan...
                    </>
                  ) : (
                    "Ya, Batalkan Pesanan"
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ImagePreviewModal
        src={previewImage?.src ?? null}
        alt={previewImage?.alt ?? "Pratinjau gambar"}
        title={previewImage?.title}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}
