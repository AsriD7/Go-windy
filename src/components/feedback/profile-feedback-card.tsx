"use client";

import { useState } from "react";
import { ChevronDown, MessageSquare } from "lucide-react";
import { CustomerFeedbackSection } from "@/components/feedback/customer-feedback-section";
import { cn } from "@/lib/utils";
import type { CustomerFeedbackRow } from "@/lib/feedback-meta";

interface ProfileFeedbackCardProps {
  feedbacks: CustomerFeedbackRow[];
}

export function ProfileFeedbackCard({ feedbacks }: ProfileFeedbackCardProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-3xl border border-border bg-card shadow-xs">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left transition-colors hover:bg-secondary/30 sm:px-8"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <MessageSquare className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold tracking-tight">
              Keluhan &amp; Masukan
            </h2>
            <p className="truncate text-xs text-muted-foreground">
              {feedbacks.length > 0
                ? `${feedbacks.length} masukan terkirim`
                : "Sampaikan kendala atau saran untuk Go.Windy"}
            </p>
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="border-t border-border/70 px-6 pb-6 pt-5 sm:px-8">
          <p className="text-sm text-muted-foreground">
            Sampaikan kendala unit sepeda, pelayanan petugas, atau saran untuk
            meningkatkan layanan Go.Windy.
          </p>
          <div className="mt-4">
            <CustomerFeedbackSection initialFeedbacks={feedbacks} />
          </div>
        </div>
      )}
    </section>
  );
}
