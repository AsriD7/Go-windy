"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  Loader2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/notifications";
import { formatBookingDateTime } from "@/lib/booking-status";
import { cn } from "@/lib/utils";
import type { Notification, NotificationType } from "@/types/database";

interface NotificationBellProps {
  notifications: Notification[];
  unreadCount: number;
}

const TYPE_META: Record<
  NotificationType,
  { icon: typeof Info; className: string }
> = {
  payment_verified: {
    icon: CheckCircle2,
    className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  payment_rejected: {
    icon: XCircle,
    className: "bg-destructive/10 text-destructive",
  },
  broadcast: {
    icon: Info,
    className: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  system: {
    icon: Info,
    className: "bg-secondary text-muted-foreground",
  },
};

export function NotificationBell({
  notifications,
  unreadCount,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function handleMarkAll() {
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (!res.ok) {
        toast.error(res.message ?? "Gagal menandai notifikasi.");
        return;
      }
      toast.success("Semua notifikasi ditandai dibaca.");
    });
  }

  function handleRead(id: string) {
    startTransition(async () => {
      await markNotificationReadAction(id);
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifikasi"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
              <p className="text-sm font-semibold text-foreground">Notifikasi</p>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAll}
                  disabled={isPending}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline disabled:opacity-60"
                >
                  {isPending ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <CheckCheck className="h-3 w-3" />
                  )}
                  Tandai semua
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                  <Bell className="h-6 w-6 text-muted-foreground/50" />
                  <p className="text-xs text-muted-foreground">
                    Belum ada notifikasi.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border/60">
                  {notifications.map((n) => {
                    const meta = TYPE_META[n.type];
                    const Icon = meta.icon;
                    return (
                      <li key={n.id}>
                        <button
                          type="button"
                          onClick={() => handleRead(n.id)}
                          className={cn(
                            "flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/40",
                            !n.is_read && "bg-primary/[0.04]"
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                              meta.className
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-foreground">
                                {n.title}
                              </span>
                              {!n.is_read && (
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                              )}
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                              {n.message}
                            </span>
                            <span className="mt-1 block text-[10px] text-muted-foreground/80">
                              {formatBookingDateTime(n.created_at)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {notifications.some((n) => n.booking_id) && (
              <div className="border-t border-border/70 px-4 py-2.5 text-center">
                <Link
                  href="/bookings"
                  onClick={() => setOpen(false)}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Lihat pesanan saya
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
