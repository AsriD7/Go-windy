"use client";

import { useRouter } from "next/navigation";
import { Bike as BikeIcon } from "lucide-react";
import type { CatalogBikeItem } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
import { useBikeSheet } from "@/components/catalog/bike-detail-sheet";

interface HomeBikeCardProps {
  bike: CatalogBikeItem;
}

/** Kartu sepeda untuk beranda: kategori ringkas + aksi Detail. */
export function HomeBikeCard({ bike }: HomeBikeCardProps) {
  const router = useRouter();
  const { openBikeSheet } = useBikeSheet();

  function openDetail() {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches
    ) {
      openBikeSheet(bike.slug);
    } else {
      router.push(`/katalog/${bike.slug}`);
    }
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <button
        type="button"
        onClick={openDetail}
        aria-label={`Lihat detail ${bike.name}`}
        className="group relative block aspect-16/10 w-full overflow-hidden bg-secondary/70 text-left"
      >
        {bike.image_url ? (
          <div
            role="img"
            aria-label={bike.name}
            style={{ backgroundImage: `url(${bike.image_url})` }}
            className="h-full w-full bg-cover bg-center transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-secondary via-accent/40 to-background">
            <BikeIcon className="h-10 w-10 text-primary/70" />
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-lime px-2.5 py-1 text-[10px] font-semibold text-lime-foreground">
          {bike.category.name}
        </span>
      </button>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
          {bike.name}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <p className="text-sm font-bold text-primary">
            {formatRupiah(bike.hourly_rate)}
            <span className="text-[11px] font-normal text-muted-foreground">
              /jam
            </span>
          </p>
          <button
            type="button"
            onClick={openDetail}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            Detail
          </button>
        </div>
      </div>
    </article>
  );
}
