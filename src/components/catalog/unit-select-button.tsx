"use client";

import { useRouter } from "next/navigation";
import { ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart-store";

export function SelectedCartBanner() {
  const router = useRouter();
  const { items, removeBike } = useCart();

  if (items.length === 0) return null;

  return (
    <div className="sticky bottom-4 z-20 mx-auto max-w-5xl">
      <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-card/95 p-4 shadow-lg backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-primary">
            {items.length} sepeda dipilih
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {items.map((item) => (
              <span
                key={item.bikeId}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground"
              >
                {item.bikeName}
                <button
                  type="button"
                  onClick={() => removeBike(item.bikeId)}
                  aria-label={`Hapus ${item.bikeName}`}
                  className="text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => router.push("/keranjang")}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          <ShoppingBag className="h-4 w-4" />
          Atur Jadwal & Lanjut
        </button>
      </div>
    </div>
  );
}
