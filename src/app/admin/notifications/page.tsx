import { Megaphone } from "lucide-react";
import { BroadcastList } from "@/components/admin/broadcast-list";
import { BroadcastNotificationForm } from "@/components/admin/broadcast-notification-form";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Notifikasi Admin" };
export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  await requireAdmin();

  const supabase = await createClient();
  const { data: broadcasts } = await supabase
    .from("notifications")
    .select("id, title, message, created_at")
    .eq("type", "broadcast")
    .order("created_at", { ascending: false })
    .limit(20);

  // Broadcast dibuat satu baris per pelanggan; ringkas per judul+pesan+waktu.
  const seen = new Set<string>();
  const recent = (broadcasts ?? []).filter((b) => {
    const key = `${b.title}|${b.message}|${b.created_at}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          Notifikasi
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kirim informasi global ke seluruh pelanggan. Notifikasi tampil di ikon
          lonceng dashboard pelanggan.
        </p>
      </header>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">
            Buat Broadcast Baru
          </h2>
        </div>
        <BroadcastNotificationForm />
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-foreground">
          Broadcast Terbaru
        </h2>
        <BroadcastList items={recent} />
      </section>
    </div>
  );
}
