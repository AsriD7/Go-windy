export default function BookingsLoading() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="h-16 border-b border-border bg-card animate-pulse" />
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <div className="h-10 w-48 bg-secondary animate-pulse rounded-xl mb-6" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-secondary/50 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
