import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export interface AuthContext {
  user: User;
  profile: Profile;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export const getOptionalAuth = cache(async (): Promise<AuthContext | null> => {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return {
      user,
      profile: {
        id: user.id,
        full_name: (user.user_metadata?.full_name as string) ?? "",
        phone: (user.user_metadata?.phone as string) ?? null,
        role: "customer",
        created_at: user.created_at,
        updated_at: user.created_at,
      },
    };
  }

  return { user, profile };
});

export async function requireUser(nextPath?: string): Promise<AuthContext> {
  const auth = await getOptionalAuth();
  if (!auth) {
    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${query}`);
  }
  return auth;
}

export async function requireAdmin(nextPath = "/admin"): Promise<AuthContext> {
  const auth = await requireUser(nextPath);
  if (auth.profile.role !== "admin") {
    redirect("/");
  }
  return auth;
}
