import Link from "next/link";
import { AdminFeedbackList } from "@/components/admin/admin-feedback-list";
import {
  FEEDBACK_CATEGORIES,
  getAdminFeedbacks,
} from "@/lib/feedback";
import { cn } from "@/lib/utils";
import type { FeedbackCategory, FeedbackStatus } from "@/types/database";

export const metadata = { title: "Keluhan & Masukan Admin" };

export default async function AdminFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status ?? "all") as FeedbackStatus | "all";
  const category = (params.category ?? "all") as FeedbackCategory | "all";

  const [feedbacks, allFeedbacks] = await Promise.all([
    getAdminFeedbacks({ status, category }),
    getAdminFeedbacks(),
  ]);

  const newCount = allFeedbacks.filter((f) => f.status === "new").length;
  const reviewedCount = allFeedbacks.filter(
    (f) => f.status === "reviewed"
  ).length;
  const resolvedCount = allFeedbacks.filter(
    (f) => f.status === "resolved"
  ).length;

  const statusTabs: { key: FeedbackStatus | "all"; label: string; count: number }[] = [
    { key: "all", label: "Semua", count: allFeedbacks.length },
    { key: "new", label: "Baru", count: newCount },
    { key: "reviewed", label: "Ditinjau", count: reviewedCount },
    { key: "resolved", label: "Selesai", count: resolvedCount },
  ];

  function buildHref(nextStatus: string, nextCategory: string) {
    const query = new URLSearchParams();
    if (nextStatus !== "all") query.set("status", nextStatus);
    if (nextCategory !== "all") query.set("category", nextCategory);
    const qs = query.toString();
    return `/admin/feedback${qs ? `?${qs}` : ""}`;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Keluhan &amp; Masukan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tinjau laporan kondisi unit, keluhan penyewaan, dan saran pelanggan.
        </p>
      </div>

      {/* Filter Status */}
      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {statusTabs.map((tab) => {
          const active = status === tab.key;
          return (
            <Link
              key={tab.key}
              href={buildHref(tab.key, category)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 text-[10px]",
                  active
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-secondary text-foreground"
                )}
              >
                {tab.count}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Filter Kategori */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Link
          href={buildHref(status, "all")}
          className={cn(
            "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
            category === "all"
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          Semua Kategori
        </Link>
        {FEEDBACK_CATEGORIES.map((cat) => {
          const active = category === cat.value;
          return (
            <Link
              key={cat.value}
              href={buildHref(status, cat.value)}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                active
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {cat.label}
            </Link>
          );
        })}
      </div>

      <AdminFeedbackList items={feedbacks} />
    </div>
  );
}
