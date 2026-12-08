"use client";

import { useState, useTransition } from "react";
import { Loader2, Megaphone, Send } from "lucide-react";
import { toast } from "sonner";
import { broadcastNotificationAction } from "@/actions/notifications";

export function BroadcastNotificationForm() {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData();
    formData.set("title", title.trim());
    formData.set("message", message.trim());

    startTransition(async () => {
      const res = await broadcastNotificationAction(formData);
      if (!res.ok) {
        toast.error(res.message ?? "Gagal mengirim notifikasi.");
        return;
      }
      toast.success(
        `Notifikasi terkirim ke ${res.count ?? 0} pelanggan.`
      );
      setTitle("");
      setMessage("");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="notif-title" className="block text-xs font-semibold text-foreground">
          Judul
        </label>
        <input
          id="notif-title"
          type="text"
          required
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Contoh: Pemeliharaan armada akhir pekan"
          className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="notif-message" className="block text-xs font-semibold text-foreground">
          Pesan
        </label>
        <textarea
          id="notif-message"
          required
          rows={4}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tulis informasi yang ingin disampaikan ke seluruh pelanggan..."
          className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Minimal 5 karakter</span>
          <span>{message.length}/1000</span>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending || title.trim().length < 3 || message.trim().length < 5}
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
            Kirim ke Semua Pelanggan
          </>
        )}
      </button>

      <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
        <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Notifikasi akan muncul di ikon lonceng dashboard setiap pelanggan.
      </p>
    </form>
  );
}
