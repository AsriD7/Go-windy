export default function KatalogLoading() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="h-16 border-b border-border bg-card animate-pulse" />
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="h-10 w-48 bg-secondary animate-pulse rounded-xl mb-6" />
        <div className="h-12 w-full bg-secondary animate-pulse rounded-2xl mb-8" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-secondary/50 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
