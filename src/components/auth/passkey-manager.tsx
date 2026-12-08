"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deletePasskeyAction } from "@/actions/passkeys";
import { isPasskeySupported, registerPasskey } from "@/lib/passkeys-client";

export interface PasskeyItem {
  id: string;
  device_label: string | null;
  created_at: string;
  last_used_at: string | null;
}

interface PasskeyManagerProps {
  passkeys: PasskeyItem[];
}

export function PasskeyManager({ passkeys }: PasskeyManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isRegistering, setIsRegistering] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!isPasskeySupported()) return null;

  async function handleRegister() {
    setIsRegistering(true);
    try {
      const label = window.prompt(
        "Nama perangkat (opsional), mis. 'HP Samsung' atau 'Laptop':",
        ""
      );
      await registerPasskey(label || undefined);
      toast.success("Sidik jari berhasil didaftarkan.");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mendaftarkan sidik jari.";
      if (
        message.toLowerCase().includes("cancel") ||
        message.toLowerCase().includes("abort")
      ) {
        toast.error("Pendaftaran dibatalkan.");
      } else {
        toast.error(message);
      }
    } finally {
      setIsRegistering(false);
    }
  }

  function handleDelete(pk: PasskeyItem) {
    if (!window.confirm("Hapus passkey ini? Anda tidak bisa login sidik jari dengan perangkat ini lagi."))
      return;
    setDeletingId(pk.id);
    startTransition(async () => {
      const res = await deletePasskeyAction(pk.id);
      if (!res.ok) {
        toast.error(res.message ?? "Gagal menghapus passkey.");
      } else {
        toast.success("Passkey dihapus.");
        router.refresh();
      }
      setDeletingId(null);
    });
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Login cepat dengan sidik jari atau Face ID. Passkey tersimpan aman di
        perangkat ini dan tidak dapat dipindahkan.
      </p>

      {passkeys.length > 0 && (
        <ul className="space-y-2">
          {passkeys.map((pk) => {
            const busy = isPending && deletingId === pk.id;
            return (
              <li
                key={pk.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-secondary/20 p-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Fingerprint className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {pk.device_label || "Perangkat"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Terdaftar {new Date(pk.created_at).toLocaleDateString("id-ID")}
                      {pk.last_used_at
                        ? ` Â· Terakhir dipakai ${new Date(pk.last_used_at).toLocaleDateString("id-ID")}`
                        : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(pk)}
                  disabled={busy}
                  aria-label="Hapus passkey"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive transition-colors hover:bg-destructive/15 disabled:opacity-60"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        onClick={handleRegister}
        disabled={isRegistering}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {isRegistering ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
        {isRegistering ? "Mendaftarkan..." : "Daftarkan Sidik Jari"}
      </button>
    </div>
  );
}
