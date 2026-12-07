import Link from "next/link";
import { Bike, CalendarCheck2, Shield, User } from "lucide-react";
import { CartNavButton } from "@/components/layout/cart-nav-button";
import { getOptionalAuth } from "@/lib/auth";

interface SiteHeaderProps {
  activePath?: "home" | "catalog" | "cart" | "bookings" | "profile";
}

export async function SiteHeader({ activePath }: SiteHeaderProps) {
  const auth = await getOptionalAuth();
  const isAdmin = auth?.profile.role === "admin";

  return (
    <header className="sticky top-0 z-30 hidden border-b border-border/80 bg-background/90 backdrop-blur-md md:block">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Bike className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-foreground">
            Go.Windy
          </span>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-1.5 sm:gap-2.5"
        >
          <Link
            href="/katalog"
            className={`inline-flex h-10 items-center rounded-xl px-3 text-sm font-medium transition-colors ${
              activePath === "catalog"
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            Katalog
          </Link>

          {auth ? (
            <Link
              href="/bookings"
              className={`hidden h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium transition-colors sm:inline-flex ${
                activePath === "bookings"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <CalendarCheck2 className="h-4 w-4" />
              Pesanan
            </Link>
          ) : null}

          <CartNavButton isActive={activePath === "cart"} />

          {auth ? (
            <>
              {isAdmin ? (
                <Link
                  href="/admin"
                  className="hidden h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary md:inline-flex"
                >
                  <Shield className="h-4 w-4 text-primary" />
                  Admin
                </Link>
              ) : null}
              <Link
                href="/profile"
                className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-medium transition-opacity hover:opacity-90 ${
                  activePath === "profile"
                    ? "bg-foreground text-background"
                    : "bg-primary text-primary-foreground"
                }`}
              >
                <User className="h-4 w-4" />
                <span className="hidden max-w-24 truncate sm:inline">
                  {auth.profile.full_name.split(" ")[0] || "Profil"}
                </span>
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Masuk
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
