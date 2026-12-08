"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "@/lib/validators/auth";

export interface AuthActionState {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  requiresEmailVerification?: boolean;
}

function sanitizeNextPath(rawNext: unknown): string | null {
  if (typeof rawNext !== "string") return null;
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null;
  }
  return trimmed;
}

function mapAuthError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Email atau kata sandi salah.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Email belum diverifikasi. Silakan cek kotak masuk email kamu terlebih dahulu.";
  }
  if (normalized.includes("user already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan akun yang ada.";
  }
  if (normalized.includes("email rate limit exceeded")) {
    return "Batas pengiriman email Supabase tercapai (maksimal 2 email per jam dengan layanan bawaan). Tunggu sekitar 1 jam, atau gunakan SMTP sendiri / nonaktifkan konfirmasi email untuk pengujian.";
  }
  if (
    normalized.includes("only request this after") ||
    normalized.includes("for security purposes")
  ) {
    return "Terlalu cepat mencoba lagi. Tunggu sekitar 1 menit lalu ulangi.";
  }
  if (normalized.includes("rate limit")) {
    return "Terlalu banyak percobaan. Coba lagi beberapa saat.";
  }
  if (normalized.includes("email address") && normalized.includes("invalid")) {
    return "Alamat email tidak valid. Gunakan alamat email yang benar.";
  }
  return `Terjadi kendala saat memproses permintaan autentikasi. Silakan coba lagi. [Debug: ${message}]`;
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Konfigurasi Supabase belum diisi. Tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali email dan kata sandi kamu.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      ok: false,
      message: mapAuthError(error?.message ?? ""),
    };
  }

  const safeNext = sanitizeNextPath(parsed.data.next);
  let targetPath = safeNext ?? "/";

  if (!safeNext) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (profile?.role === "admin") {
      targetPath = "/admin";
    }
  }

  revalidatePath("/", "layout");
  redirect(targetPath);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Konfigurasi Supabase belum diisi. Tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local.",
    };
  }

  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Mohon lengkapi data pendaftaran dengan benar.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();

  const headerStore = await headers();
  const forwardedHost = headerStore.get("x-forwarded-host");
  const host = forwardedHost ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  const origin = host
    ? `${proto}://${host}`
    : process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        full_name: parsed.data.fullName,
        phone: parsed.data.phone,
      },
    },
  });

  if (error) {
    return {
      ok: false,
      message: mapAuthError(error.message),
    };
  }

  if (!data.session) {
    return {
      ok: true,
      requiresEmailVerification: true,
      message:
        "Akun berhasil dibuat. Silakan cek email kamu untuk verifikasi sebelum masuk.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function updateProfileAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: "Konfigurasi Supabase belum diisi.",
    };
  }

  const parsed = updateProfileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data profil kamu.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      ok: false,
      message: "Sesi telah berakhir. Silakan login kembali.",
    };
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
    })
    .eq("id", user.id);

  if (updateError) {
    return {
      ok: false,
      message: "Gagal menyimpan perubahan profil. Silakan coba lagi.",
    };
  }

  await supabase.auth.updateUser({
    data: {
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
    },
  });

  revalidatePath("/profile");
  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "Profil berhasil diperbarui.",
  };
}
