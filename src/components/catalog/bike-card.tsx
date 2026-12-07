import Link from "next/link";
import { Bike } from "lucide-react";
import type { CatalogBikeItem } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";

interface BikeCardProps {
  bike: CatalogBikeItem;
}

/** Kartu sepeda ringkas: foto, kategori, nama, ketersediaan, harga. */
export function BikeCard({ bike }: BikeCardProps) {
  return (
    <Link
      href={`/katalog/${bike.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all hover:border-primary/40 hover:shadow-sm"
    >
      <div className="relative aspect-4/3 w-full overflow-hidden bg-secondary/70">
        {bike.image_url ? (
          <div
            role="img"
            aria-label={bike.name}
            style={{ backgroundImage: `url(${bike.image_url})` }}
            className="h-full w-full bg-cover bg-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-secondary via-accent/40 to-background">
            <Bike className="h-8 w-8 text-primary/70" />
          </div>
        )}
        <span className="absolute left-2.5 top-2.5 rounded-full bg-lime px-2 py-0.5 text-[10px] font-semibold text-lime-foreground">
          {bike.category.name}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <h2 className="font-display text-sm leading-snug font-semibold tracking-tight text-foreground sm:text-base">
          {bike.name}
        </h2>
        <p className="mt-auto pt-2 text-sm font-bold text-primary">
          {formatRupiah(bike.hourly_rate)}
          <span className="text-[11px] font-normal text-muted-foreground">
            /jam
          </span>
        </p>
      </div>
    </Link>
  );
}
