import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "categories", label: "Kategori" },
  { key: "bikes", label: "Sepeda" },
] as const;

export function AdminInventoryTabs({ active }: { active: string }) {
  return (
    <div className="flex gap-2">
      {TABS.map((tab) => {
        const isActive = active === tab.key;
        return (
          <Link
            key={tab.key}
            href={`/admin/inventory?tab=${tab.key}`}
            className={cn(
              "rounded-full px-3.5 py-2 text-xs font-semibold transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
