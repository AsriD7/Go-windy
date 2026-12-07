"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import type { Category } from "@/types/database";

interface CatalogFiltersProps {
  categories: Category[];
  activeCategory?: string;
  initialSearch?: string;
}

/** Filter katalog ringkas: pencarian + chip kategori. */
export function CatalogFilters({
  categories,
  activeCategory = "",
  initialSearch = "",
}: CatalogFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState(initialSearch);
  const [, startTransition] = useTransition();

  function updateQuery(updates: { kategori?: string | null; q?: string | null }) {
    const nextParams = new URLSearchParams(searchParams.toString());

    if (updates.kategori !== undefined) {
      if (updates.kategori) nextParams.set("kategori", updates.kategori);
      else nextParams.delete("kategori");
    }

    if (updates.q !== undefined) {
      const trimmed = updates.q?.trim() ?? "";
      if (trimmed) nextParams.set("q", trimmed);
      else nextParams.delete("q");
    }

    const queryString = nextParams.toString();
    const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
    startTransition(() => router.replace(targetUrl, { scroll: false }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateQuery({ q: searchValue });
  }

  return (
    <div className="space-y-3">
      <form onSubmit={handleSubmit} role="search" className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          name="q"
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          placeholder="Cari nama atau model sepeda"
          aria-label="Cari sepeda"
          className="h-12 w-full rounded-2xl border border-border bg-card pl-11 pr-10 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none"
        />
        {searchValue ? (
          <button
            type="button"
            onClick={() => {
              setSearchValue("");
              if (initialSearch) updateQuery({ q: null });
            }}
            aria-label="Hapus pencarian"
            className="absolute inset-y-0 right-2 my-auto flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </form>

      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => updateQuery({ kategori: null })}
          aria-pressed={!activeCategory}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
            !activeCategory
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-foreground hover:border-primary/40"
          }`}
        >
          Semua
        </button>

        {categories.map((category) => {
          const isSelected =
            activeCategory.toLowerCase() === category.slug.toLowerCase();
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => updateQuery({ kategori: category.slug })}
              aria-pressed={isSelected}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground hover:border-primary/40"
              }`}
            >
              {category.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
