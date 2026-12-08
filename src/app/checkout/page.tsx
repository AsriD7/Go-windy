import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CheckoutWorkspace } from "@/components/checkout/checkout-workspace";
import { MobilePageHeader } from "@/components/layout/mobile-page-header";
import { SiteHeader } from "@/components/layout/site-header";
import { requireUser } from "@/lib/auth";
import { getActivePaymentMethods } from "@/lib/bookings";
import { getRentalRules } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Checkout Pesanan",
  description:
    "Konfirmasi rincian sewa sepeda, pilih metode pembayaran, dan kunci unit sementara sebelum unggah bukti bayar.",
};

export default async function CheckoutPage() {
  const auth = await requireUser("/checkout");
  const [paymentMethodsResult, rulesResult] = await Promise.all([
    getActivePaymentMethods(),
    getRentalRules(),
  ]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <MobilePageHeader title="Checkout" backHref="/keranjang" />
      <SiteHeader />

      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-20 pt-4 sm:px-6 md:pt-10">
        <div className="hidden md:block">
          <Link
            href="/keranjang"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Keranjang
          </Link>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Checkout
          </h1>
        </div>

        <CheckoutWorkspace
          customer={{
            fullName: auth.profile.full_name,
            email: auth.user.email ?? "",
            phone: auth.profile.phone,
          }}
          paymentMethods={paymentMethodsResult.methods}
          rules={rulesResult.rules}
          isPreviewMode={
            paymentMethodsResult.isPreviewMode || rulesResult.isPreviewMode
          }
        />
      </main>
    </div>
  );
}
