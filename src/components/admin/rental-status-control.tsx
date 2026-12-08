"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { updateRentalStatusAction } from "@/actions/admin";
import {
  ALLOWED_RENTAL_TRANSITIONS,
  RENTAL_STATUS_META,
  formatBookingDateTime,
} from "@/lib/booking-status";
import type { RentalStatus } from "@/types/database";

interface RentalStatusControlProps {
  bookingId: string;
  currentStatus: RentalStatus;
  pickedUpAt: string | null;
  returnedAt: string | null;
}

export function RentalStatusControl({
  bookingId,
  currentStatus,
  pickedUpAt,
  returnedAt,
}: RentalStatusControlProps) {
  const router = useRouter();
  const [selectedStatus, setSelectedStatus] = useState<RentalStatus>(currentStatus);
  const [isPending, startTransition] = useTransition();

  const allowedNext = ALLOWED_RENTAL_TRANSITIONS[currentStatus] ?? [];
  const selectableStatuses: RentalStatus[] = [currentStatus, ...allowedNext];

  function submitStatus(nextStatus: RentalStatus) {
    if (nextStatus === currentStatus) return;
    startTransition(async () => {
      const formData = new FormData();
      formData.set("bookingId", bookingId);
      formData.set("rentalStatus", nextStatus);
      const result = await updateRentalStatusAction(formData);
      if (result.ok) {
        setSelectedStatus(nextStatus);
        toast.success(result.message ?? "Status penyewaan diperbarui.");
        router.refresh();
      } else {
        toast.error(result.message ?? "Gagal memperbarui status penyewaan.");
      }
    });
  }

  const quickAction:
    | { next: RentalStatus; label: string; icon: "pickup" | "return" }
    | null =
    currentStatus === "not_picked_up"
      ? {
          next: "rented",
          label: "Konfirmasi Pengambilan Unit",
          icon: "pickup",
        }
      : currentStatus === "rented" ||
          currentStatus === "awaiting_return" ||
          currentStatus === "overdue"
        ? {
            next: "completed",
            label: "Tandai Unit Dikembalikan (Selesai)",
            icon: "return",
          }
        : null;

  return (
    <div className="mt-4 space-y-3 border-t border-border/70 pt-4">
      {(pickedUpAt || returnedAt) && (
        <dl className="grid grid-cols-2 gap-2 rounded-xl bg-secondary/40 px-3 py-2.5 text-xs">
          <div>
            <dt className="text-muted-foreground">Diambil</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {pickedUpAt ? formatBookingDateTime(pickedUpAt) : "-"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Dikembalikan</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {returnedAt ? formatBookingDateTime(returnedAt) : "-"}
            </dd>
          </div>
        </dl>
      )}

      {quickAction ? (
        <button
          type="button"
          disabled={isPending}
          onClick={() => submitStatus(quickAction.next)}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : quickAction.icon === "pickup" ? (
            <PlayCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          {quickAction.label}
        </button>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitStatus(selectedStatus);
        }}
        className="space-y-1.5"
      >
        <label
          htmlFor={`rental-status-${bookingId}`}
          className="block text-xs font-medium text-muted-foreground"
        >
          Ubah status penyewaan manual
        </label>
        <div className="flex gap-2">
          <select
            id={`rental-status-${bookingId}`}
            name="rentalStatus"
            value={selectedStatus}
            disabled={isPending}
            onChange={(e) => setSelectedStatus(e.target.value as RentalStatus)}
            className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary/40 focus:outline-none disabled:opacity-60"
          >
            {selectableStatuses.map((status) => (
              <option key={status} value={status}>
                {RENTAL_STATUS_META[status].label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={isPending || selectedStatus === currentStatus}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  );
}
