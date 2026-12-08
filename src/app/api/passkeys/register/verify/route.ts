import { NextResponse, type NextRequest } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getWebAuthnConfig } from "@/lib/webauthn";

const CHALLENGE_COOKIE = "passkey_reg_challenge";

export async function POST(request: NextRequest) {
  const auth = await requireUser("/profile");
  const { rpID, origin } = getWebAuthnConfig();

  const expectedChallenge = request.cookies.get(CHALLENGE_COOKIE)?.value;
  if (!expectedChallenge) {
    return NextResponse.json(
      { ok: false, message: "Sesi pendaftaran kedaluwarsa. Coba lagi." },
      { status: 400 }
    );
  }

  let body: { response?: unknown; deviceLabel?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload tidak valid." },
      { status: 400 }
    );
  }

  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response: body.response as never,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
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

  if (!verification.verified || !verification.registrationInfo) {
    return NextResponse.json(
      { ok: false, message: "Pendaftaran sidik jari gagal diverifikasi." },
      { status: 400 }
    );
  }

  const { credential } = verification.registrationInfo;
  const admin = createAdminClient();

  const { error } = await admin.from("passkey_credentials").insert({
    user_id: auth.user.id,
    credential_id: credential.id,
    public_key: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: credential.transports ?? [],
    device_label: body.deviceLabel?.trim()?.slice(0, 60) || null,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, message: `Gagal menyimpan passkey: ${error.message}` },
      { status: 500 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(CHALLENGE_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
