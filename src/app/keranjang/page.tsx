import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CartWorkspace } from "@/components/cart/cart-workspace";
import { MobilePageHeader } from "@/components/layout/mobile-page-header";
import { SiteHeader } from "@/components/layout/site-header";
import { getOptionalAuth } from "@/lib/auth";
import { getRentalRules } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Keranjang Sepeda",
  description:
    "Atur jadwal sewa bersama dan lanjutkan ke checkout. Cek ketersediaan bersama untuk beberapa sepeda.",
};

export default async function CartPage() {
  const [auth, rulesResult] = await Promise.all([
    getOptionalAuth(),
    getRentalRules(),
  ]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <MobilePageHeader title="Keranjang" backHref="/katalog" />
      <SiteHeader activePath="cart" />

      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-20 pt-4 sm:px-6 md:pt-10">
        <div className="hidden flex-col gap-3 md:flex md:flex-row md:items-end md:justify-between">
          <div>
            <Link
              href="/katalog"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Lanjut Pilih Sepeda
            </Link>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Keranjang & Cek Jadwal
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Semua sepeda disewa pada tanggal dan jam yang sama. Jika memilih
              beberapa sepeda, periksa ketersediaannya bersama sebelum lanjut ke
              pembayaran.
            </p>
          </div>
        </div>

        <CartWorkspace
          rules={rulesResult.rules}
          isAuthenticated={Boolean(auth)}
          isPreviewMode={rulesResult.isPreviewMode}
        />
      </main>
    </div>
  );
}
