"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bike,
  CalendarCheck2,
  Home,
  MapPin,
  Megaphone,
  MessageSquare,
  Settings,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

type IconKey =
  | "home"
  | "calendar"
  | "bike"
  | "location"
  | "users"
  | "feedback"
  | "notifications"
  | "chart"
  | "settings";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: IconKey;
}

const ICONS: Record<IconKey, typeof Home> = {
  home: Home,
  calendar: CalendarCheck2,
  bike: Bike,
  location: MapPin,
  users: Users,
  feedback: MessageSquare,
  notifications: Megaphone,
  chart: BarChart3,
  settings: Settings,
};

interface AdminNavProps {
  items: AdminNavItem[];
  variant?: "sidebar" | "bottom";
}

export function AdminNav({ items, variant = "sidebar" }: AdminNavProps) {
  const pathname = usePathname();

  function isActive(href: string): boolean {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  }

  if (variant === "bottom") {
    return (
      <nav
        aria-label="Navigasi admin"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="mx-auto flex max-w-lg items-stretch">
          {items.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className={cn("h-5 w-5", active && "stroke-[2.25]")} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav aria-label="Navigasi admin" className="flex-1 space-y-1 overflow-y-auto p-3">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-lime text-lime-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
