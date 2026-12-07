import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Bike } from "lucide-react";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Daftar",
  description: "Buat akun pelanggan Kayuh untuk memesan sepeda secara online.",
};

interface RegisterPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps) {
  const params = await searchParams;
  const nextPath =
    typeof params.next === "string" && params.next.startsWith("/")
      ? params.next
      : undefined;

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
        <div className="rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Bike className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-wider text-highlight uppercase">
                Go.Windy
              </p>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                Buat Akun Pelanggan
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Daftar sekali untuk memilih beberapa unit sepeda sekaligus, mengunci
            jadwal, dan melacak riwayat sewa kamu.
          </p>

          <div className="mt-6">
            <RegisterForm />
          </div>

          <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
            Sudah punya akun?{" "}
            <Link
              href={
                nextPath
                  ? `/login?next=${encodeURIComponent(nextPath)}`
                  : "/login"
              }
              className="font-semibold text-primary hover:underline"
            >
              Masuk di sini
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
