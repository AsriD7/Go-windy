"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export interface NotificationActionResult {
  ok: boolean;
  message?: string;
  count?: number;
}

export async function markNotificationReadAction(
  id: string
): Promise<NotificationActionResult> {
  const auth = await requireUser("/");
  if (!id) return { ok: false, message: "Notifikasi tidak valid." };

  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("user_id", auth.user.id);

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<NotificationActionResult> {
  const auth = await requireUser("/");

  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", auth.user.id)
    .eq("is_read", false);

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function broadcastNotificationAction(
  formData: FormData
): Promise<NotificationActionResult> {
  await requireAdmin();

  const title = String(formData.get("title") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (title.length < 3) {
    return { ok: false, message: "Judul minimal 3 karakter." };
  }
  if (message.length < 5) {
    return { ok: false, message: "Pesan minimal 5 karakter." };
  }
  if (message.length > 1000) {
    return { ok: false, message: "Pesan maksimal 1.000 karakter." };
  }

  const supabase = await createClient();
  const { data: profiles } = await supabase.from("profiles").select("id");

  const recipients = (profiles ?? []).map((p) => p.id);
  if (recipients.length === 0) {
    return { ok: false, message: "Belum ada pelanggan untuk dikirimi notifikasi." };
  }

  const rows = recipients.map((userId) => ({
    user_id: userId,
    type: "broadcast" as const,
    title,
    message,
  }));

  const { error } = await supabase.from("notifications").insert(rows);
  if (error) {
    return { ok: false, message: "Gagal mengirim notifikasi. Coba lagi." };
  }

  revalidatePath("/admin/notifications");
  revalidatePath("/", "layout");
  return { ok: true, count: recipients.length };
}

export async function deleteBroadcastAction(
  formData: FormData
): Promise<NotificationActionResult> {
  await requireAdmin();

  const title = String(formData.get("title") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const createdAt = String(formData.get("created_at") ?? "").trim();

  if (!title || !message || !createdAt) {
    return { ok: false, message: "Data broadcast tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .delete()
    .eq("type", "broadcast")
    .eq("title", title)
    .eq("message", message)
    .eq("created_at", createdAt);

  if (error) {
    return { ok: false, message: `Gagal menghapus broadcast: ${error.message}` };
  }

  revalidatePath("/admin/notifications");
  revalidatePath("/", "layout");
  return { ok: true };
}
