import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Bike } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { PasskeyLoginButton } from "@/components/auth/passkey-login-button";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke akun Go.Windy untuk memesan sepeda dan memantau pesanan kamu.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath =
    typeof params.next === "string" && params.next.startsWith("/")
      ? params.next
      : undefined;
  const hasConfirmError = params.error === "confirm";

  return (
    <div className="flex min-h-dvh flex-col bg-background px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke beranda
        </Link>
      </div>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Bike className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                Go.Windy
              </p>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                Masuk ke Akun
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Lanjutkan pemesanan sepeda, pantau status verifikasi pembayaran, atau
            kelola jadwal sewa kamu.
          </p>

          <div className="mt-6">
            {hasConfirmError ? (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
              >
                Tautan konfirmasi tidak valid atau sudah kedaluwarsa. Silakan
                masuk, atau daftar ulang untuk meminta tautan baru.
              </div>
            ) : null}
            <LoginForm nextPath={nextPath} />

            <div className="my-4 flex items-center gap-3">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">atau</span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <PasskeyLoginButton nextPath={nextPath} />
          </div>

          <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
            Belum punya akun?{" "}
            <Link
              href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
              className="font-semibold text-primary hover:underline"
            >
              Daftar sekarang
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
