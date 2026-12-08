import Link from "next/link";
import { redirect } from "next/navigation";
import { Bike, Home } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { AdminNav, type AdminNavItem } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireAdmin();
  if (auth.profile.role !== "admin") {
    redirect("/");
  }

  const navItems: AdminNavItem[] = [
    { href: "/admin", label: "Ringkasan", icon: "home" },
    { href: "/admin/bookings", label: "Booking", icon: "calendar" },
    { href: "/admin/inventory", label: "Inventaris", icon: "bike" },
    { href: "/admin/locations", label: "Lokasi", icon: "location" },
    { href: "/admin/customers", label: "Pelanggan", icon: "users" },
    { href: "/admin/feedback", label: "Masukan", icon: "feedback" },
    { href: "/admin/notifications", label: "Notifikasi", icon: "notifications" },
    { href: "/admin/reports", label: "Laporan", icon: "chart" },
    { href: "/admin/settings", label: "Pengaturan", icon: "settings" },
  ];

  return (
    <div className="min-h-dvh bg-muted/30">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Bike className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-semibold tracking-tight">
              Go.Windy
            </p>
            <p className="text-[11px] font-medium text-muted-foreground">
              Panel Admin
            </p>
          </div>
        </div>

        <AdminNav items={navItems} />

        <div className="border-t border-border p-4">
          <p className="truncate text-sm font-semibold text-foreground">
            {auth.profile.full_name || "Admin"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {auth.user.email}
          </p>
          <div className="mt-3 flex gap-2">
            <Link
              href="/"
              className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-border text-xs font-medium hover:bg-secondary"
            >
              Ke Situs
            </Link>
            <form action={logoutAction} className="flex-1">
              <button
                type="submit"
                className="h-9 w-full rounded-lg bg-destructive/10 text-xs font-semibold text-destructive hover:bg-destructive/15"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Top bar mobile */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 md:hidden">
        <Link href="/admin" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Bike className="h-4 w-4" />
          </span>
          <span className="font-display text-base font-semibold">Admin</span>
        </Link>
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium"
        >
          <Home className="h-3.5 w-3.5" />
          Situs
        </Link>
      </header>

      <div className="md:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-8">
          {children}
        </div>
      </div>

      {/* Bottom nav mobile */}
      <AdminNav items={navItems} variant="bottom" />
    </div>
  );
}
