import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { ActiveRentalBanner } from "@/components/bookings/active-rental-banner";
import { AppBottomNav } from "@/components/layout/app-bottom-nav";
import { ServiceWorkerRegistrar } from "@/components/pwa/service-worker-registrar";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Kayuh - Sewa Sepeda Online",
    template: "%s | Kayuh",
  },
  description:
    "Pesan sepeda secara online dengan pengecekan ketersediaan unit real-time, pilihan multi-unit dalam satu transaksi, dan alur booking yang cepat.",
  applicationName: "Kayuh",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Kayuh",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { url: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/pwa-icon/192", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1b4332",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${fraunces.variable}`}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <ActiveRentalBanner />
        <div className="pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pb-0">
          {children}
        </div>
        <AppBottomNav />
        <ServiceWorkerRegistrar />
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
