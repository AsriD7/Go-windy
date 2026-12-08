"use client";

import { useRef, useState } from "react";
import { Eye, ImageIcon, Loader2, X } from "lucide-react";
import { ImagePreviewModal } from "@/components/ui/image-preview-modal";
import { compressImageToWebp } from "@/lib/image-compress";

type Bucket = "bike-images" | "payment-qris";

interface ImageUploadInputProps {
  name: string;
  bucket: Bucket;
  label?: string;
  defaultValue?: string | null;
}

export function ImageUploadInput({
  name,
  bucket,
  label = "Gambar",
  defaultValue = null,
}: ImageUploadInputProps) {
  const [url, setUrl] = useState<string | null>(defaultValue);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function handleFile(file: File | null) {
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const processedFile = await compressImageToWebp(file, {
        maxDimension: bucket === "payment-qris" ? 1200 : 1600,
        quality: bucket === "payment-qris" ? 0.92 : 0.82,
      });
      const body = new FormData();
      body.append("file", processedFile);
      body.append("bucket", bucket);
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = (await res.json()) as { ok?: boolean; url?: string; message?: string };
      if (!res.ok || !data.ok || !data.url) {
        setError(data.message ?? "Gagal mengunggah gambar.");
        return;
      }
      setUrl(data.url);
    } catch {
      setError("Terjadi kesalahan jaringan saat mengunggah.");
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <input type="hidden" name={name} value={url ?? ""} />
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
      />

      {url ? (
        <div className="relative overflow-hidden rounded-xl border border-border bg-background">
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            aria-label={`Pratinjau ${label.toLowerCase()}`}
            className="group relative block w-full cursor-zoom-in focus:outline-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={label}
              className="h-28 w-full object-cover transition-opacity group-hover:opacity-90"
            />
            <span className="pointer-events-none absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white opacity-90 transition-opacity group-hover:opacity-100">
              <Eye className="h-3 w-3" />
              Pratinjau
            </span>
          </button>
          <button
            type="button"
            onClick={() => setUrl(null)}
            aria-label="Hapus gambar"
            className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-card/90 text-destructive shadow-xs hover:bg-card"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="flex h-24 w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border bg-background text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground disabled:opacity-60"
        >
          {isUploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <ImageIcon className="h-5 w-5" />
          )}
          {isUploading ? "Mengunggah..." : `Pilih ${label.toLowerCase()}`}
        </button>
      )}

      {url ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          className="mt-1.5 text-xs font-medium text-primary hover:underline disabled:opacity-60"
        >
          {isUploading ? "Mengunggah..." : "Ganti gambar"}
        </button>
      ) : null}

      {error ? (
        <p className="mt-1 text-xs text-destructive">{error}</p>
      ) : null}

      <ImagePreviewModal
        src={isPreviewOpen ? url : null}
        alt={label}
        title={label}
        onClose={() => setIsPreviewOpen(false)}
      />
    </div>
  );
}
