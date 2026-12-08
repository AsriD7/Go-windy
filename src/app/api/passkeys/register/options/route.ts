import { NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getWebAuthnConfig } from "@/lib/webauthn";

const CHALLENGE_COOKIE = "passkey_reg_challenge";

export async function POST() {
  const auth = await requireUser("/profile");
  const { rpID, rpName } = getWebAuthnConfig();

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("passkey_credentials")
    .select("credential_id, transports")
    .eq("user_id", auth.user.id);

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID: new TextEncoder().encode(auth.user.id),
    userName: auth.user.email ?? auth.user.id,
    userDisplayName: auth.profile.full_name || auth.user.email || "Pelanggan",
    attestationType: "none",
    excludeCredentials: (existing ?? []).map((c) => ({
      id: c.credential_id,
      transports: (c.transports ?? []) as AuthenticatorTransportFuture[],
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
    },
  });

  const response = NextResponse.json({ options });
  response.cookies.set(CHALLENGE_COOKIE, options.challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });
  return response;
}

type AuthenticatorTransportFuture =
  | "ble"
  | "cable"
  | "hybrid"
  | "internal"
  | "nfc"
  | "smart-card"
  | "usb";
