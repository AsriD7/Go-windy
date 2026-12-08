export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-48 bg-secondary animate-pulse rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-secondary/50 animate-pulse" />
        ))}
      </div>
      <div className="h-96 rounded-2xl bg-secondary/50 animate-pulse" />
    </div>
  );
}
