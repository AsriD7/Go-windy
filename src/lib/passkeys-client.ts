import {
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";

async function postJson(url: string, body?: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok && data.ok !== false, data, status: res.status };
}

export async function registerPasskey(deviceLabel?: string) {
  const optRes = await postJson("/api/passkeys/register/options");
  if (!optRes.ok || !optRes.data?.options) {
    throw new Error(optRes.data?.message ?? "Gagal memulai pendaftaran passkey.");
  }

  const regResponse = await startRegistration({
    optionsJSON: optRes.data.options,
  });

  const verifyRes = await postJson("/api/passkeys/register/verify", {
    response: regResponse,
    deviceLabel,
  });
  if (!verifyRes.ok) {
    throw new Error(verifyRes.data?.message ?? "Gagal menyimpan passkey.");
  }
  return true;
}

export async function loginWithPasskey() {
  const optRes = await postJson("/api/passkeys/login/options");
  if (!optRes.ok || !optRes.data?.options) {
    throw new Error(optRes.data?.message ?? "Gagal memulai login passkey.");
  }

  const authResponse = await startAuthentication({
    optionsJSON: optRes.data.options,
  });

  const verifyRes = await postJson("/api/passkeys/login/verify", {
    response: authResponse,
  });
  if (!verifyRes.ok) {
    throw new Error(verifyRes.data?.message ?? "Login passkey gagal.");
  }
  return true;
}

export function isPasskeySupported() {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined"
  );
}
