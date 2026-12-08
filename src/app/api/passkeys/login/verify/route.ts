import { NextResponse, type NextRequest } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getWebAuthnConfig } from "@/lib/webauthn";

const CHALLENGE_COOKIE = "passkey_auth_challenge";

export async function POST(request: NextRequest) {
  const { rpID, origin } = getWebAuthnConfig();

  const expectedChallenge = request.cookies.get(CHALLENGE_COOKIE)?.value;
  if (!expectedChallenge) {
    return NextResponse.json(
      { ok: false, message: "Sesi login kedaluwarsa. Coba lagi." },
      { status: 400 }
    );
  }

  let body: { response?: { id?: string; response?: unknown } };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload tidak valid." },
      { status: 400 }
    );
  }

  const credentialId = body.response?.id;
  if (!credentialId) {
    return NextResponse.json(
      { ok: false, message: "Kredensial tidak valid." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: stored } = await admin
    .from("passkey_credentials")
    .select("*")
    .eq("credential_id", credentialId)
    .maybeSingle();

  if (!stored) {
    return NextResponse.json(
      { ok: false, message: "Passkey tidak dikenali di perangkat ini." },
      { status: 404 }
    );
  }

  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response: body.response as never,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
      credential: {
        id: stored.credential_id,
        publicKey: new Uint8Array(Buffer.from(stored.public_key, "base64url")),
        counter: Number(stored.counter),
        transports: (stored.transports ?? []) as never,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message: err instanceof Error ? err.message : "Verifikasi gagal.",
      },
      { status: 400 }
    );
  }

  if (!verification.verified) {
    return NextResponse.json(
      { ok: false, message: "Verifikasi sidik jari gagal." },
      { status: 401 }
    );
  }

  // Perbarui counter untuk mencegah replay.
  await admin
    .from("passkey_credentials")
    .update({
      counter: verification.authenticationInfo.newCounter,
      last_used_at: new Date().toISOString(),
    })
    .eq("id", stored.id);

  // Buat sesi Supabase: ambil email user lalu tukar magic-link token menjadi sesi.
  const { data: userData, error: userError } =
    await admin.auth.admin.getUserById(stored.user_id);

  if (userError || !userData.user?.email) {
    return NextResponse.json(
      { ok: false, message: "Akun untuk passkey ini tidak ditemukan." },
      { status: 404 }
    );
  }

  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: userData.user.email,
  });

  const tokenHash = linkData?.properties?.hashed_token;
  if (linkError || !tokenHash) {
    return NextResponse.json(
      { ok: false, message: "Gagal membuat sesi. Coba lagi." },
      { status: 500 }
    );
  }

  const supabase = await createClient();
  const { error: otpError } = await supabase.auth.verifyOtp({
    type: "email",
    token_hash: tokenHash,
  });

  if (otpError) {
    return NextResponse.json(
      { ok: false, message: `Gagal memulai sesi: ${otpError.message}` },
      { status: 500 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(CHALLENGE_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
