"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { isPasskeySupported, loginWithPasskey } from "@/lib/passkeys-client";

interface PasskeyLoginButtonProps {
  nextPath?: string;
}

export function PasskeyLoginButton({ nextPath }: PasskeyLoginButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  if (!isPasskeySupported()) return null;

  async function handleLogin() {
    setIsLoading(true);
    try {
      await loginWithPasskey();
      toast.success("Berhasil masuk dengan sidik jari.");
      router.replace(nextPath || "/");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Login sidik jari gagal.";
      if (
        message.toLowerCase().includes("cancel") ||
        message.toLowerCase().includes("abort")
      ) {
        toast.error("Login sidik jari dibatalkan.");
      } else {
        toast.error(message);
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogin}
      disabled={isLoading}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary disabled:opacity-60"
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Fingerprint className="h-4 w-4 text-primary" />
      )}
      {isLoading ? "Memverifikasi..." : "Masuk dengan Sidik Jari"}
    </button>
  );
}
