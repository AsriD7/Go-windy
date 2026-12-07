"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart-store";

interface CartNavButtonProps {
  isActive?: boolean;
}

export function CartNavButton({ isActive = false }: CartNavButtonProps) {
  const { count } = useCart();

  return (
    <Link
      href="/keranjang"
      aria-label={count > 0 ? `Keranjang (${count} unit)` : "Keranjang"}
      className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
        isActive
          ? "border-primary/40 bg-accent text-accent-foreground"
          : "border-border bg-card text-foreground hover:bg-secondary"
      }`}
    >
      <ShoppingBag className="h-4 w-4" />
      {count > 0 ? (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground shadow-xs">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
