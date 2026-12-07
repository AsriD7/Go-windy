"use client";

import { ArrowRight } from "lucide-react";

interface StickyBikeCtaProps {
  hourlyRateLabel: string;
  availableCount: number;
}

/**
 * Bar aksi melayang di mobile untuk halaman detail sepeda.
 * Mengarahkan pengguna ke daftar unit fisik untuk dipilih.
 * Diposisikan tepat di atas bottom navigation.
 */
export function StickyBikeCta({
  hourlyRateLabel,
  availableCount,
}: StickyBikeCtaProps) {
  const handleClick = () => {
    document
      .getElementById("daftar-unit")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      className="fixed inset-x-0 z-30 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-md md:hidden"
      style={{
        bottom: "calc(4rem + env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground">Mulai dari</p>
          <p className="text-base font-bold text-primary">
            {hourlyRateLabel}
            <span className="text-[11px] font-normal text-muted-foreground">
              /jam
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={handleClick}
          disabled={availableCount === 0}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {availableCount === 0 ? "Unit habis" : "Pilih unit"}
          {availableCount > 0 ? <ArrowRight className="h-4 w-4" /> : null}
        </button>
      </div>
    </div>
  );
}
