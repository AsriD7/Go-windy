import Link from "next/link";
import { ArrowRight, Bike } from "lucide-react";
import type { CatalogBikeItem } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";

interface HomeBikeCardProps {
  bike: CatalogBikeItem;
}

/** Kartu sepeda ringkas untuk carousel beranda. */
export function HomeBikeCard({ bike }: HomeBikeCardProps) {
  return (
    <article className="flex w-64 shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-xs">
      <Link
        href={`/katalog/${bike.slug}`}
        className="relative block aspect-16/10 w-full overflow-hidden bg-secondary/70"
      >
        {bike.image_url ? (
          <div
            role="img"
            aria-label={bike.name}
            style={{ backgroundImage: `url(${bike.image_url})` }}
            className="h-full w-full bg-cover bg-center"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-linear-to-br from-secondary via-accent/40 to-background px-4 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/80 bg-card/90 text-primary">
              <Bike className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">
              {bike.category.name}
            </span>
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-lime px-2.5 py-1 text-[10px] font-semibold text-lime-foreground">
          {bike.category.name}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
          {bike.name}
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {bike.category.name}
        </p>
        <p className="mt-2 text-sm font-bold text-primary">
          {formatRupiah(bike.hourly_rate)}
          <span className="text-[11px] font-normal text-muted-foreground">
            /jam
          </span>
        </p>

        <Link
          href={`/katalog/${bike.slug}`}
          className="mt-3 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-lime/60 px-3 text-xs font-semibold text-lime-foreground transition-colors hover:bg-lime"
        >
          Lihat detail
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
