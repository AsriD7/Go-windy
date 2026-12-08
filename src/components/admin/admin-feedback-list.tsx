"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageSquare,
  Phone,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteFeedbackAction,
  updateFeedbackStatusAction,
} from "@/actions/feedback";
import { formatBookingDateTime } from "@/lib/booking-status";
import {
  FEEDBACK_CATEGORY_MAP,
  FEEDBACK_STATUS_META,
  type AdminFeedbackRow,
} from "@/lib/feedback-meta";
import { cn } from "@/lib/utils";
import type { FeedbackStatus } from "@/types/database";

interface AdminFeedbackListProps {
  items: AdminFeedbackRow[];
}

const STATUS_OPTIONS: { value: FeedbackStatus; label: string }[] = [
  { value: "new", label: "Baru" },
  { value: "reviewed", label: "Ditinjau" },
  { value: "resolved", label: "Selesai" },
];

function FeedbackItemCard({ item }: { item: AdminFeedbackRow }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<FeedbackStatus>(item.status);
  const [adminNote, setAdminNote] = useState<string>(item.admin_note ?? "");
  const [isDeleting, setIsDeleting] = useState(false);

  const statusMeta = FEEDBACK_STATUS_META[item.status];
  const hasChanges =
    status !== item.status ||
    (adminNote.trim() || null) !== (item.admin_note ?? null);

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData();
    formData.set("id", item.id);
    formData.set("status", status);
    formData.set("admin_note", adminNote);

    startTransition(async () => {
      const result = await updateFeedbackStatusAction(formData);
      if (!result.ok) {
        toast.error(result.message ?? "Gagal memperbarui masukan.");
        return;
      }
      toast.success(result.message ?? "Masukan diperbarui.");
      router.refresh();
    });
  }

  async function handleDelete() {
    if (!window.confirm("Hapus masukan ini secara permanen?")) return;
    setIsDeleting(true);
    try {
      const formData = new FormData();
      formData.set("id", item.id);
      await deleteFeedbackAction(formData);
      toast.success("Masukan berhasil dihapus.");
      router.refresh();
    } catch {
      toast.error("Gagal menghapus masukan.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <article
      className={cn(
        "rounded-2xl border bg-card p-4 shadow-xs sm:p-5",
        item.status === "new"
          ? "border-amber-500/45 bg-amber-500/[0.02]"
          : "border-border"
      )}
    >
      {/* Header kartu */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-secondary px-2.5 py-0.5 text-xs font-semibold text-foreground">
              {FEEDBACK_CATEGORY_MAP[item.category]}
            </span>
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                statusMeta.badgeClassName
              )}
            >
              {statusMeta.label}
            </span>
            {item.rating ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <Star className="h-3 w-3 fill-current" />
                {item.rating}/5
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              {item.customer_name}
            </span>
            {item.customer_phone && (
              <a
                href={`tel:${item.customer_phone.replace(/[^0-9+]/g, "")}`}
                className="inline-flex items-center gap-1 hover:text-primary"
              >
                <Phone className="h-3 w-3" />
                {item.customer_phone}
              </a>
            )}
            <span>&bull; {formatBookingDateTime(item.created_at)}</span>
          </div>
        </div>

        {item.booking_id && item.booking_code && (
          <Link
            href={`/admin/bookings/${item.booking_id}`}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 font-mono text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            {item.booking_code}
            <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>

      {/* Isi keluhan / masukan */}
      <div className="mt-3 rounded-xl border border-border/70 bg-secondary/25 px-3.5 py-3 text-sm leading-relaxed whitespace-pre-line text-foreground">
        {item.message}
      </div>

      {item.resolved_at && item.status === "resolved" && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Diselesaikan pada {formatBookingDateTime(item.resolved_at)}
        </p>
      )}

      {/* Form tindak lanjut admin */}
      <form
        onSubmit={handleSave}
        className="mt-4 space-y-3 border-t border-border/70 pt-3.5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted-foreground">
              Status:
            </span>
            {STATUS_OPTIONS.map((opt) => {
              const active = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="inline-flex h-8 items-center gap-1 self-start rounded-lg px-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50 sm:self-auto"
          >
            {isDeleting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            Hapus
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            maxLength={500}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            placeholder="Tulis tanggapan atau catatan tindak lanjut (terlihat oleh pelanggan)..."
            className="h-9 flex-1 rounded-xl border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isPending || !hasChanges}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                Simpan Tindak Lanjut
              </>
            )}
          </button>
        </div>
      </form>
    </article>
  );
}

export function AdminFeedbackList({ items }: AdminFeedbackListProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card px-4 py-12 text-center">
        <MessageSquare className="h-7 w-7 text-muted-foreground/60" />
        <p className="text-sm font-medium text-foreground">
          Belum ada keluhan atau masukan
        </p>
        <p className="text-xs text-muted-foreground">
          Masukan pelanggan dari halaman profil atau detail pesanan akan muncul di sini.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <FeedbackItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}
