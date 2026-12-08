"use client";

export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
}

const CONVERTIBLE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function toWebpFileName(originalName: string): string {
  const trimmed = originalName.trim() || "image";
  const dotIndex = trimmed.lastIndexOf(".");
  const base = dotIndex > 0 ? trimmed.slice(0, dotIndex) : trimmed;
  return `${base}.webp`;
}

async function loadImageSource(
  file: File
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback ke HTMLImageElement jika createImageBitmap gagal
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal memuat gambar."));
      el.src = objectUrl;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

/**
 * Mengonversi dan mengecilkan gambar (JPG/PNG/WebP) ke WebP ringan di browser.
 * File non-gambar (mis. PDF) langsung dikembalikan apa adanya.
 */
export async function compressImageToWebp(
  file: File,
  options: CompressImageOptions = {}
): Promise<File> {
  const mime = file.type.toLowerCase();
  if (!CONVERTIBLE_IMAGE_TYPES.has(mime)) {
    return file;
  }

  if (typeof document === "undefined") {
    return file;
  }

  const maxDimension = options.maxDimension ?? 1600;
  const quality = options.quality ?? 0.82;

  try {
    const { source, width, height, cleanup } = await loadImageSource(file);
    try {
      if (!width || !height) return file;

      const longestSide = Math.max(width, height);
      const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext("2d");
      if (!ctx) return file;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/webp", quality);
      });

      if (!blob || blob.type !== "image/webp") {
        return file;
      }

      // Jika file asli sudah WebP, tidak di-resize, dan hasil baru malah lebih besar, pertahankan file asli.
      if (mime === "image/webp" && scale === 1 && blob.size >= file.size) {
        return file;
      }

      return new File([blob], toWebpFileName(file.name), {
        type: "image/webp",
        lastModified: Date.now(),
      });
    } finally {
      cleanup();
    }
  } catch {
    return file;
  }
}
