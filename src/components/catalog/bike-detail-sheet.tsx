"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Bike, Loader2, X } from "lucide-react";
import { getBikeDetailAction, type BikeDetailPayload } from "@/actions/catalog";
import { AddToCartPanel } from "@/components/catalog/add-to-cart-panel";
import { formatRupiah } from "@/lib/format";
import type { Json } from "@/types/database";

const SPEC_LABELS: Record<string, string> = {
  frame: "Rangka",
  gear: "Transmisi",
  wheel: "Ukuran Roda",
  motor: "Motor",
  battery: "Baterai",
  brake: "Sistem Rem",
  brakes: "Sistem Rem",
  suspension: "Suspensi",
  weight: "Berat",
  range: "Jarak Tempuh",
  color: "Warna",
  size: "Ukuran",
};

function parseSpecs(specs: Json): Array<{ key: string; label: string; value: string }> {
  if (!specs || typeof specs !== "object" || Array.isArray(specs)) return [];
  const entries: Array<{ key: string; label: string; value: string }> = [];
  for (const [rawKey, rawVal] of Object.entries(specs)) {
    if (rawVal === null || rawVal === undefined) continue;
    const value = String(rawVal).trim();
    if (!value) continue;
    const normalizedKey = rawKey.trim().toLowerCase();
    const label =
      SPEC_LABELS[normalizedKey] ??
      rawKey
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    entries.push({ key: rawKey, label, value });
  }
  return entries;
}

interface SheetContextValue {
  openBikeSheet: (slug: string) => void;
}

const SheetContext = createContext<SheetContextValue | null>(null);

export function useBikeSheet(): SheetContextValue {
  const ctx = useContext(SheetContext);
  if (!ctx) {
    throw new Error("useBikeSheet must be used within <BikeDetailSheetProvider>");
  }
  return ctx;
}

export function BikeDetailSheetProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [data, setData] = useState<BikeDetailPayload | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openBikeSheet = useCallback((nextSlug: string) => {
    setSlug(nextSlug);
    setData(null);
    setError(null);
    setIsLoading(true);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const closeSheet = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) dialog.close();
    setSlug(null);
  }, []);

  // Lock background scroll while open
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      setSlug(null);
      document.body.style.overflow = "";
    };
    const onOpen = () => {
      document.body.style.overflow = "hidden";
    };
    dialog.addEventListener("close", onClose);
    dialog.addEventListener("cancel", onOpen);
    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("cancel", onOpen);
    };
  }, []);

  // Fetch detail when slug changes
  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    getBikeDetailAction(slug)
      .then((payload) => {
        if (cancelled) return;
        if (!payload) {
          setError("Sepeda tidak ditemukan.");
        } else {
          setData(payload);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Gagal memuat detail sepeda.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const specItems = data ? parseSpecs(data.bike.specs) : [];

  return (
    <SheetContext.Provider value={{ openBikeSheet }}>
      {children}

      <dialog
        ref={dialogRef}
        className="gw-sheet"
        aria-label={data ? `Detail ${data.bike.name}` : "Detail sepeda"}
        onClick={(e) => {
          // Close when clicking the backdrop area (outside the inner panel)
          if (e.target === dialogRef.current) closeSheet();
        }}
      >
        <div className="flex max-h-[92dvh] flex-col">
          {/* Drag handle */}
          <div className="flex shrink-0 justify-center pt-2.5 pb-1">
            <span className="h-1.5 w-10 rounded-full bg-border" />
          </div>

          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                {data ? data.bike.category.name : "Detail Sepeda"}
              </p>
              <h2 className="truncate font-display text-lg font-semibold tracking-tight text-foreground">
                {data ? data.bike.name : "Memuat..."}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeSheet}
              aria-label="Tutup"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p className="text-sm">Memuat detail sepeda...</p>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-destructive/25 bg-destructive/8 px-4 py-6 text-center text-sm text-destructive">
                {error}
              </div>
            ) : data ? (
              <div className="space-y-5">
                {/* Visual */}
                <div className="relative aspect-16/10 w-full overflow-hidden rounded-2xl border border-border/80 bg-secondary/50">
                  {data.bike.image_url ? (
                    <div
                      role="img"
                      aria-label={data.bike.name}
                      style={{ backgroundImage: `url(${data.bike.image_url})` }}
                      className="h-full w-full bg-cover bg-center"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_top,#ffffff_0%,#eef1ec_70%,#e6ebe4_100%)]">
                      <Bike className="h-9 w-9 text-primary/70" />
                      <p className="mt-2 text-xs text-muted-foreground">
                        Foto unit belum diunggah
                      </p>
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-card/92 px-2.5 py-0.5 text-[11px] font-semibold text-primary shadow-xs backdrop-blur-xs">
                    {data.bike.category.name}
                  </span>
                </div>

                {/* Harga ringkas */}
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-bold tabular-nums text-foreground">
                    {formatRupiah(data.bike.hourly_rate)}
                  </span>
                  <span className="text-sm text-muted-foreground">/ jam</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {data.bike.stock} unit armada
                  </span>
                </div>

                {data.bike.description ? (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {data.bike.description}
                  </p>
                ) : null}

                {/* Spesifikasi */}
                {specItems.length > 0 ? (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      Spesifikasi
                    </h3>
                    <dl className="grid grid-cols-2 gap-2">
                      {specItems.map((spec) => (
                        <div
                          key={spec.key}
                          className="rounded-xl border border-border/70 bg-card/80 px-3 py-2"
                        >
                          <dt className="text-[11px] text-muted-foreground">
                            {spec.label}
                          </dt>
                          <dd className="text-xs font-semibold text-foreground">
                            {spec.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : null}

                {/* Panel jadwal + tambah ke keranjang */}
                <AddToCartPanel
                  bike={{
                    bikeId: data.bike.id,
                    bikeName: data.bike.name,
                    bikeSlug: data.bike.slug,
                    categoryName: data.bike.category.name,
                    categoryCode: data.bike.category.code,
                    hourlyRate: data.bike.hourly_rate,
                    imageUrl: data.bike.image_url,
                  }}
                  rules={data.rules}
                  stock={data.bike.stock}
                  embedded
                />
              </div>
            ) : null}
          </div>
        </div>
      </dialog>
    </SheetContext.Provider>
  );
}
