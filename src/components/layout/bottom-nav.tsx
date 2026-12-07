"use client";

import Link from "next/link";
import { CalendarCheck2, Home, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { cn } from "@/lib/utils";

export type MobileNavTab = "home" | "cart" | "bookings" | "profile";

interface BottomNavProps {
  activeTab?: MobileNavTab;
}

export function BottomNav({ activeTab }: BottomNavProps) {
  const { count } = useCart();

  const tabs: Array<{
    key: MobileNavTab;
    label: string;
    href: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    {
      key: "home",
      label: "Beranda",
      href: "/",
      icon: Home,
    },
    {
      key: "cart",
      label: "Keranjang",
      href: "/keranjang",
      icon: ShoppingBag,
      badge: count,
    },
    {
      key: "bookings",
      label: "Pesanan",
      href: "/bookings",
      icon: CalendarCheck2,
    },
    {
      key: "profile",
      label: "Profil",
      href: "/profile",
      icon: User,
    },
  ];

  return (
    <nav
      aria-label="Navigasi bawah mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-card/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4 items-center px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;

          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative mx-auto flex h-12 w-full max-w-20 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold transition-colors",
                isActive
                  ? "bg-lime text-lime-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className={cn(
                    "h-5 w-5 transition-transform",
                    isActive && "scale-105 stroke-[2.25]"
                  )}
                />
                {typeof tab.badge === "number" && tab.badge > 0 ? (
                  <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-highlight px-1 text-[10px] font-bold text-highlight-foreground tabular-nums">
                    {tab.badge > 99 ? "99+" : tab.badge}
                  </span>
                ) : null}
              </span>
              <span className="leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
