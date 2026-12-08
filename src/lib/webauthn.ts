/**
 * Konfigurasi Relying Party WebAuthn, diturunkan dari NEXT_PUBLIC_APP_URL.
 * rpID harus berupa hostname (tanpa skema/port); origin harus URL lengkap.
 */
export function getWebAuthnConfig() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const url = new URL(appUrl);

  return {
    rpName: "Go.Windy",
    rpID: url.hostname,
    origin: url.origin,
  };
}
