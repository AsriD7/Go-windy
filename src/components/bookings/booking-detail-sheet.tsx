"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Loader2, X } from "lucide-react";
import {
  getBookingDetailAction,
  type BookingDetailPayload,
} from "@/actions/bookings";
import { BookingDetailClient } from "@/components/bookings/booking-detail-client";

interface BookingSheetContextValue {
  openBookingSheet: (bookingId: string, bookingCode?: string) => void;
}

const BookingSheetContext = createContext<BookingSheetContextValue | null>(
  null
);

export function useBookingSheet(): BookingSheetContextValue {
  const ctx = useContext(BookingSheetContext);
  if (!ctx) {
    throw new Error(
      "useBookingSheet must be used within <BookingDetailSheetProvider>"
    );
  }
  return ctx;
}

export function BookingDetailSheetProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [data, setData] = useState<BookingDetailPayload | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const openBookingSheet = useCallback(
    (nextBookingId: string, nextBookingCode?: string) => {
      setBookingId(nextBookingId);
      setPreviewCode(nextBookingCode ?? null);
      setData(null);
      setError(null);
      setIsLoading(true);
      setRefreshTick(0);
      const dialog = dialogRef.current;
      if (dialog && !dialog.open) {
        dialog.showModal();
        document.body.style.overflow = "hidden";
      }
    },
    []
  );

  const closeSheet = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) dialog.close();
    setBookingId(null);
    setPreviewCode(null);
    document.body.style.overflow = "";
  }, []);

  const handleMutated = useCallback(() => {
    setRefreshTick((prev) => prev + 1);
  }, []);

  // Unlock background scroll when dialog closes (including Escape key)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      setBookingId(null);
      setPreviewCode(null);
      document.body.style.overflow = "";
    };
    dialog.addEventListener("close", onClose);
    return () => {
      dialog.removeEventListener("close", onClose);
      document.body.style.overflow = "";
    };
  }, []);

  // Fetch detail when bookingId or refreshTick changes
  useEffect(() => {
    if (!bookingId) return;
    let cancelled = false;
    getBookingDetailAction(bookingId)
      .then((payload) => {
        if (cancelled) return;
        if (!payload) {
          setError("Pesanan tidak ditemukan.");
        } else {
          setData(payload);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Gagal memuat detail pesanan.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId, refreshTick]);

  const headerTitle = data
    ? data.booking.booking_code
    : previewCode ?? "Memuat...";

  return (
    <BookingSheetContext.Provider value={{ openBookingSheet }}>
      {children}

      <dialog
        ref={dialogRef}
        className="gw-sheet"
        aria-label={
          data ? `Detail pesanan ${data.booking.booking_code}` : "Detail pesanan"
        }
        onClick={(e) => {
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
                Detail Pesanan
              </p>
              <h2 className="truncate font-mono text-lg font-semibold tracking-tight text-foreground">
                {headerTitle}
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
                <p className="text-sm">Memuat detail pesanan...</p>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-destructive/25 bg-destructive/8 px-4 py-6 text-center text-sm text-destructive">
                {error}
              </div>
            ) : data ? (
              <BookingDetailClient
                key={`${data.booking.id}-${data.booking.updated_at}`}
                booking={data.booking}
                cancelWindowMinutes={data.cancelWindowMinutes}
                rentalPolicy={data.rentalPolicy}
                refundPolicy={data.refundPolicy}
                adminWhatsapp={data.adminWhatsapp}
                pickupLocation={data.pickupLocation}
                feedback={data.feedback}
                embedded
                onMutated={handleMutated}
              />
            ) : null}
          </div>
        </div>
      </dialog>
    </BookingSheetContext.Provider>
  );
}
