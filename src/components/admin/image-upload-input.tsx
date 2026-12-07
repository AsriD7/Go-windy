"use client";

import { useRef, useState } from "react";
import { ImageIcon, Loader2, X } from "lucide-react";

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
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function handleFile(file: File | null) {
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className="h-28 w-full object-cover" />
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
    </div>
  );
}
