export default function GlobalLoading() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="h-16 border-b border-border bg-card animate-pulse" />
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="space-y-4">
          <div className="h-10 w-1/3 rounded-xl bg-secondary animate-pulse" />
          <div className="h-64 rounded-3xl bg-secondary/50 animate-pulse" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-32 rounded-2xl bg-secondary/50 animate-pulse" />
            <div className="h-32 rounded-2xl bg-secondary/50 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
