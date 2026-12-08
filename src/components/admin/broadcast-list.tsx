"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteBroadcastAction } from "@/actions/notifications";

export interface BroadcastItem {
  id: string;
  title: string;
  message: string;
  created_at: string;
}

interface BroadcastListProps {
  items: BroadcastItem[];
}

export function BroadcastList({ items }: BroadcastListProps) {
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function handleDelete(item: BroadcastItem) {
    if (!window.confirm("Hapus broadcast ini dari semua pelanggan?")) return;

    setDeletingId(item.id);
    const formData = new FormData();
    formData.set("title", item.title);
    formData.set("message", item.message);
    formData.set("created_at", item.created_at);

    startTransition(async () => {
      try {
        const res = await deleteBroadcastAction(formData);
        if (!res.ok) {
          toast.error(res.message ?? "Gagal menghapus broadcast.");
          return;
        }
        toast.success("Broadcast dihapus.");
      } catch {
        toast.error("Gagal menghapus broadcast.");
      } finally {
        setDeletingId(null);
      }
    });
  }

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Belum ada broadcast yang dikirim.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((b) => {
        const busy = isPending && deletingId === b.id;
        return (
          <li
            key={b.id}
            className="rounded-xl border border-border/80 bg-secondary/20 p-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">
                  {b.title}
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                  {b.message}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground/80">
                  {new Date(b.created_at).toLocaleString("id-ID")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(b)}
                disabled={busy}
                aria-label="Hapus broadcast"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive transition-colors hover:bg-destructive/15 disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
