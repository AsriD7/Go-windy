"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImagePreviewModalProps {
  src: string | null;
  alt: string;
  title?: string;
  onClose: () => void;
}

export function ImagePreviewModal({
  src,
  alt,
  title,
  onClose,
}: ImagePreviewModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [zoomedSrc, setZoomedSrc] = useState<string | null>(null);
  const isZoomed = Boolean(src) && zoomedSrc === src;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (src) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [src]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      setZoomedSrc(null);
      onClose();
    };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  const isExternalHttp =
    typeof src === "string" && /^https?:\/\//i.test(src);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title ?? alt}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          dialogRef.current.close();
        }
      }}
      className="m-auto max-h-[96dvh] w-[min(94vw,56rem)] max-w-none overflow-visible border-0 bg-transparent p-0 text-white backdrop:bg-black/80 backdrop:backdrop-blur-xs focus:outline-none"
    >
      {src ? (
        <div className="flex max-h-[94dvh] flex-col overflow-hidden rounded-2xl border border-white/12 bg-zinc-950/95 shadow-2xl">
          {/* Header bar */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
            <p className="truncate text-xs font-semibold text-white/90 sm:text-sm">
              {title ?? alt}
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomedSrc((prev) => (prev === src ? null : src))}
                aria-label={isZoomed ? "Perkecil gambar" : "Perbesar gambar"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/85 transition-colors hover:bg-white/15"
              >
                {isZoomed ? (
                  <ZoomOut className="h-4 w-4" />
                ) : (
                  <ZoomIn className="h-4 w-4" />
                )}
              </button>
              {isExternalHttp ? (
                <a
                  href={src}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Buka di tab baru"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/85 transition-colors hover:bg-white/15"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Tutup pratinjau"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Image stage */}
          <div
            onClick={() => setZoomedSrc((prev) => (prev === src ? null : src))}
            className={cn(
              "flex min-h-0 flex-1 items-center justify-center overflow-auto bg-black/40 p-3 sm:p-5",
              isZoomed ? "cursor-zoom-out items-start justify-start" : "cursor-zoom-in"
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              className={cn(
                "rounded-lg transition-transform duration-200 select-none",
                isZoomed
                  ? "max-h-none w-auto max-w-none"
                  : "max-h-[78dvh] w-auto max-w-full object-contain"
              )}
            />
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

interface ImagePreviewTriggerProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  children: React.ReactNode;
}

export function ImagePreviewTrigger({
  src,
  alt,
  title,
  className,
  children,
}: ImagePreviewTriggerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn("group relative block text-left focus:outline-none", className)}
      >
        {children}
      </button>
      <ImagePreviewModal
        src={open ? src : null}
        alt={alt}
        title={title}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
