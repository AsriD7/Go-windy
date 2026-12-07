"use client";

import { usePathname } from "next/navigation";
import { BottomNav, type MobileNavTab } from "@/components/layout/bottom-nav";

function resolveActiveTab(pathname: string | null): MobileNavTab {
  if (!pathname) return "home";
  if (pathname.startsWith("/keranjang")) return "cart";
  if (pathname.startsWith("/bookings")) return "bookings";
  if (pathname.startsWith("/profile")) return "profile";
  return "home";
}

/** Bottom navigation global; tab aktif diturunkan dari pathname. */
export function AppBottomNav() {
  const pathname = usePathname();
  // Area admin memakai navigasi admin sendiri.
  if (pathname?.startsWith("/admin")) return null;
  return <BottomNav activeTab={resolveActiveTab(pathname)} />;
}
