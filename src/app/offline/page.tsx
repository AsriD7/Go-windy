import Link from "next/link";
import { WifiOff, RotateCcw } from "lucide-react";

export const metadata = {
  title: "Tidak Ada Koneksi",
  description: "Halaman fallback saat perangkat offline.",
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-secondary text-muted-foreground">
        <WifiOff className="h-8 w-8" />
      </span>
      <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-foreground">
        Kamu sedang offline
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Proses booking dan pembayaran membutuhkan koneksi internet. Sambungkan
        kembali perangkatmu untuk melanjutkan.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
      >
        <RotateCcw className="h-4 w-4" />
        Coba lagi
      </Link>
    </div>
  );
}
