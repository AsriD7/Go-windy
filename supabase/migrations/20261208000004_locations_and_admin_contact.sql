-- ============================================================================
-- Migrasi: Fondasi Kontak Admin & Lokasi Hub (Tahap 1)
-- ============================================================================

-- 1. Tambah kolom kontak admin pada tabel settings
alter table public.settings
  add column if not exists admin_whatsapp text,
  add column if not exists admin_phone text;

-- 2. Buat tabel locations (Hub pengambilan & pengembalian)
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  area text,
  address text not null,
  landmark text,
  operating_hours text not null default '07:00 - 19:00 WITA',
  maps_url text,
  latitude double precision,
  longitude double precision,
  is_open boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_locations_sort_order on public.locations (sort_order, created_at);
create index if not exists idx_locations_is_open on public.locations (is_open);

-- 3. Aktifkan RLS & kebijakan akses tabel locations
alter table public.locations enable row level security;

drop policy if exists "Locations readable by everyone" on public.locations;
create policy "Locations readable by everyone"
  on public.locations
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert locations" on public.locations;
create policy "Admins can insert locations"
  on public.locations
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update locations" on public.locations;
create policy "Admins can update locations"
  on public.locations
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete locations" on public.locations;
create policy "Admins can delete locations"
  on public.locations
  for delete
  to authenticated
  using (public.is_admin());

-- 4. Hak akses role
grant select on public.locations to anon, authenticated;
grant insert, update, delete on public.locations to authenticated;
grant all privileges on public.locations to service_role;

-- 5. Seed awal lokasi hub (aman dijalankan berulang kali)
insert into public.locations (
  name,
  slug,
  area,
  address,
  landmark,
  operating_hours,
  maps_url,
  latitude,
  longitude,
  is_open,
  sort_order
)
values
  (
    'Hub Pantai Losari',
    'hub-pantai-losari',
    'Anjungan City of Makassar',
    'Jl. Penghibur No. 12, Kec. Ujung Pandang, Makassar',
    'Dekat Masjid Amirul Mukminin',
    '06:00 - 22:00 WITA',
    'https://maps.google.com/?q=-5.1436,119.4079',
    -5.1436,
    119.4079,
    true,
    1
  ),
  (
    'Hub CPI Center Point',
    'hub-cpi-center-point',
    'Sunset Quay & Lego-Lego',
    'Kawasan Center Point of Indonesia, Sunset Cove, Makassar',
    'Pintu Masuk Kuliner Lego-Lego',
    '06:00 - 21:00 WITA',
    'https://maps.google.com/?q=-5.1518,119.3992',
    -5.1518,
    119.3992,
    true,
    2
  ),
  (
    'Hub Benteng Rotterdam',
    'hub-benteng-rotterdam',
    'Wisata Sejarah Fort Rotterdam',
    'Jl. Ujung Pandang No. 1, Bulo Gading, Makassar',
    'Gerbang Utama Sisi Timur',
    '07:00 - 19:00 WITA',
    'https://maps.google.com/?q=-5.1340,119.4053',
    -5.1340,
    119.4053,
    true,
    3
  ),
  (
    'Hub Taman Macan & Unhas',
    'hub-taman-macan-unhas',
    'Jalur Hijau & Kampus Tamalanrea',
    'Jl. Perintis Kemerdekaan KM 10 / Area Danau Unhas, Makassar',
    'Area Parkir Danau Unhas',
    '06:00 - 20:00 WITA',
    'https://maps.google.com/?q=-5.1319,119.4883',
    -5.1319,
    119.4883,
    true,
    4
  )
on conflict (slug) do nothing;
