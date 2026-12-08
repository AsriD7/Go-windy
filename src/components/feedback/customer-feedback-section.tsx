"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Send,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { submitFeedbackAction } from "@/actions/feedback";
import { formatBookingDateTime } from "@/lib/booking-status";
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CATEGORY_MAP,
  FEEDBACK_STATUS_META,
  type CustomerFeedbackRow,
} from "@/lib/feedback-meta";
import { cn } from "@/lib/utils";
import type { FeedbackCategory } from "@/types/database";

interface CustomerFeedbackSectionProps {
  initialFeedbacks: CustomerFeedbackRow[];
  bookingId?: string;
  bookingCode?: string;
  compact?: boolean;
}

export function CustomerFeedbackSection({
  initialFeedbacks,
  bookingId,
  bookingCode,
  compact = false,
}: CustomerFeedbackSectionProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [category, setCategory] = useState<FeedbackCategory>(
    bookingId ? "unit" : "complaint"
  );
  const [rating, setRating] = useState<number>(0);
  const [message, setMessage] = useState<string>("");
  const [showForm, setShowForm] = useState<boolean>(!compact);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 5) {
      toast.error("Tuliskan pesan atau keluhan minimal 5 karakter.");
      return;
    }

    const formData = new FormData();
    formData.set("category", category);
    if (rating > 0) formData.set("rating", String(rating));
    formData.set("message", trimmed);
    if (bookingId) formData.set("bookingId", bookingId);

    startTransition(async () => {
      const result = await submitFeedbackAction(formData);
      if (!result.ok) {
        toast.error(result.message ?? "Gagal mengirim masukan.");
        return;
      }
      toast.success(result.message ?? "Masukan terkirim.");
      setMessage("");
      setRating(0);
      if (compact) setShowForm(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {compact && !showForm ? (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
        >
          <MessageSquarePlus className="h-4 w-4 text-primary" />
          {initialFeedbacks.length > 0
            ? "Kirim Masukan / Keluhan Lainnya"
            : "Beri Ulasan atau Laporkan Kendala Pesanan Ini"}
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {bookingCode && (
            <div className="flex items-center justify-between rounded-xl bg-secondary/50 px-3.5 py-2 text-xs">
              <span className="text-muted-foreground">Terkait pesanan</span>
              <span className="font-mono font-semibold text-foreground">
                {bookingCode}
              </span>
            </div>
          )}

          {/* Kategori */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-foreground">
              Kategori Masukan
            </label>
            <div className="flex flex-wrap gap-1.5">
              {FEEDBACK_CATEGORIES.map((item) => {
                const active = category === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setCategory(item.value)}
                    className={cn(
                      "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {FEEDBACK_CATEGORIES.find((c) => c.value === category)?.description}
            </p>
          </div>

          {/* Rating opsional */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-foreground">
              Penilaian Layanan (opsional)
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(rating === star ? 0 : star)}
                    aria-label={`${star} bintang`}
                    className="rounded-lg p-1.5 transition-transform hover:scale-110 focus:outline-none"
                  >
                    <Star
                      className={cn(
                        "h-5 w-5 transition-colors",
                        active
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/40 hover:text-amber-400/70"
                      )}
                    />
                  </button>
                );
              })}
              {rating > 0 && (
                <span className="ml-1.5 text-xs font-medium text-muted-foreground">
                  {rating}/5
                </span>
              )}
            </div>
          </div>

          {/* Pesan */}
          <div className="space-y-1.5">
            <label
              htmlFor={bookingId ? `fb-msg-${bookingId}` : "fb-msg-profile"}
              className="block text-xs font-semibold text-foreground"
            >
              Detail Keluhan atau Masukan
            </label>
            <textarea
              id={bookingId ? `fb-msg-${bookingId}` : "fb-msg-profile"}
              rows={compact ? 3 : 4}
              maxLength={1500}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ceritakan pengalaman sewa sepeda, kondisi unit, atau kendala yang Anda alami..."
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Minimal 5 karakter</span>
              <span>{message.length}/1500</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={isPending || message.trim().length < 5}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Kirim Masukan
                </>
              )}
            </button>
            {compact && (
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      )}

      {/* Riwayat masukan pelanggan */}
      {initialFeedbacks.length > 0 && (
        <div className="space-y-2.5 border-t border-border/70 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Riwayat Masukan Anda ({initialFeedbacks.length})
          </p>
          <div className="space-y-2.5">
            {initialFeedbacks.map((fb) => {
              const statusMeta = FEEDBACK_STATUS_META[fb.status];
              return (
                <div
                  key={fb.id}
                  className="rounded-2xl border border-border/80 bg-secondary/20 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-background px-2 py-0.5 font-semibold text-foreground ring-1 ring-border/70">
                        {FEEDBACK_CATEGORY_MAP[fb.category]}
                      </span>
                      {fb.booking_code && (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          #{fb.booking_code}
                        </span>
                      )}
                      {fb.rating ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600 dark:text-amber-400">
                          <Star className="h-3 w-3 fill-current" />
                          {fb.rating}
                        </span>
                      ) : null}
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                        statusMeta.badgeClassName
                      )}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground">
                    {fb.message}
                  </p>

                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Dikirim {formatBookingDateTime(fb.created_at)}
                  </p>

                  {fb.admin_note && (
                    <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 p-2.5 text-xs">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <div>
                        <p className="font-semibold text-foreground">
                          Tanggapan Admin
                        </p>
                        <p className="mt-0.5 whitespace-pre-line text-muted-foreground">
                          {fb.admin_note}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
