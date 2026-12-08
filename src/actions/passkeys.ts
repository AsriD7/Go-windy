"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export interface PasskeyActionResult {
  ok: boolean;
  message?: string;
}

export async function deletePasskeyAction(id: string): Promise<PasskeyActionResult> {
  const auth = await requireUser("/profile");
  if (!id) return { ok: false, message: "Passkey tidak valid." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("passkey_credentials")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) {
    return { ok: false, message: `Gagal menghapus passkey: ${error.message}` };
  }

  revalidatePath("/profile");
  return { ok: true };
}
