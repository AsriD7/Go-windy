-- ============================================================================
-- Migrasi 10: Kredensial Passkey (WebAuthn)
-- ============================================================================
-- Menyimpan public key credential per user untuk login biometrik.
-- Verifikasi assertion saat login membutuhkan akses lintas-user, sehingga
-- endpoint login memakai service_role; RLS di sini menjaga akses user biasa.

create table if not exists public.passkey_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  credential_id text not null unique,
  public_key text not null,
  counter bigint not null default 0,
  transports text[] not null default '{}',
  device_label text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index if not exists idx_passkey_credentials_user_id
  on public.passkey_credentials(user_id);

create index if not exists idx_passkey_credentials_credential_id
  on public.passkey_credentials(credential_id);

alter table public.passkey_credentials enable row level security;

drop policy if exists "Users can view own passkeys" on public.passkey_credentials;
create policy "Users can view own passkeys"
  on public.passkey_credentials for select
  using (user_id = auth.uid());

drop policy if exists "Users can delete own passkeys" on public.passkey_credentials;
create policy "Users can delete own passkeys"
  on public.passkey_credentials for delete
  using (user_id = auth.uid());

drop policy if exists "Admins can manage all passkeys" on public.passkey_credentials;
create policy "Admins can manage all passkeys"
  on public.passkey_credentials for all
  using (public.is_admin())
  with check (public.is_admin());

-- Insert/update dilakukan lewat service_role di endpoint server (RLS bypass).
grant select, delete on public.passkey_credentials to authenticated;
grant all on public.passkey_credentials to service_role;
