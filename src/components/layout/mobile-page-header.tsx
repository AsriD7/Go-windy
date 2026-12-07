import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface MobilePageHeaderProps {
  title: string;
  backHref?: string;
  backLabel?: string;
  /** Slot aksi di sisi kanan (mis. counter, badge). */
  right?: React.ReactNode;
}

/**
 * Header ringkas gaya aplikasi untuk halaman dalam: tombol kembali + judul.
 * Hanya tampil di mobile (md:hidden); desktop memakai SiteHeader.
 */
export function MobilePageHeader({
  title,
  backHref = "/",
  backLabel = "Kembali",
  right,
}: MobilePageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur-md md:hidden">
      <div className="flex h-14 items-center justify-between gap-2 px-4">
        <div className="flex min-w-0 items-center gap-1.5">
          <Link
            href={backHref}
            aria-label={backLabel}
            className="-ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-secondary"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="truncate font-display text-lg font-semibold tracking-tight text-foreground">
            {title}
          </h1>
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
    </header>
  );
}
