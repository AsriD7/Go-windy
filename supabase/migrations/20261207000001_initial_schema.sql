-- ============================================================================
-- Phase 1: Initial Schema â€” Sistem Penyewaan Sepeda (Kayuh)
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. ENUM TYPES
-- ----------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'admin');

create type public.unit_status as enum ('available', 'maintenance', 'inactive');

create type public.booking_status as enum (
  'pending_payment',
  'pending_verification',
  'confirmed',
  'rejected',
  'cancelled',
  'expired'
);

create type public.payment_status as enum (
  'unpaid',
  'pending_verification',
  'verified',
  'rejected'
);

create type public.rental_status as enum (
  'not_picked_up',
  'rented',
  'awaiting_return',
  'completed',
  'overdue'
);

create type public.payment_method_type as enum ('bank_transfer', 'qris');

-- ----------------------------------------------------------------------------
-- 2. UTILITY TRIGGER FUNCTION (updated_at)
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. CORE TABLES
-- ----------------------------------------------------------------------------

-- 3.1 Profiles (terhubung ke auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile saat user mendaftar via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'phone',
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3.2 Categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  code text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- 3.3 Bikes (model/katalog sepeda)
create table public.bikes (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text,
  specs jsonb not null default '{}'::jsonb,
  hourly_rate integer not null check (hourly_rate > 0),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_bikes_category_id on public.bikes(category_id);

create trigger trg_bikes_updated_at
  before update on public.bikes
  for each row execute function public.set_updated_at();

-- 3.4 Bike Units (unit fisik individual, mis. MTB-001)
create table public.bike_units (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.bikes(id) on delete cascade,
  unit_code text not null unique,
  status public.unit_status not null default 'available',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_bike_units_bike_id on public.bike_units(bike_id);
create index idx_bike_units_status on public.bike_units(status);

create trigger trg_bike_units_updated_at
  before update on public.bike_units
  for each row execute function public.set_updated_at();

-- 3.5 Payment Methods (Bank transfer / QRIS yang dikonfigurasi admin)
create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  type public.payment_method_type not null,
  account_number text,
  account_holder text,
  qris_image_url text,
  instructions text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_payment_methods_updated_at
  before update on public.payment_methods
  for each row execute function public.set_updated_at();

-- 3.6 Settings (singleton konfigurasi global)
create table public.settings (
  id integer primary key default 1 check (id = 1),
  buffer_minutes integer not null default 30 check (buffer_minutes >= 0),
  hold_minutes integer not null default 10 check (hold_minutes > 0),
  cancel_window_minutes integer not null default 60 check (cancel_window_minutes >= 0),
  min_rental_hours numeric(4,1) not null default 1 check (min_rental_hours > 0),
  max_rental_hours numeric(4,1) not null default 12 check (max_rental_hours >= min_rental_hours),
  open_time time not null default '07:00',
  close_time time not null default '19:00',
  rental_policy text not null default 'Sepeda wajib dikembalikan tepat waktu dalam kondisi baik. Pembatalan mandiri maksimal 1 jam setelah booking dibuat.',
  refund_policy text not null default 'Pengembalian dana untuk pembayaran terverifikasi mengikuti kebijakan operasional pengelola.',
  updated_at timestamptz not null default now()
);

create trigger trg_settings_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

insert into public.settings (id) values (1) on conflict (id) do nothing;

-- 3.7 Bookings
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  user_id uuid not null references public.profiles(id) on delete restrict,
  start_time timestamptz not null,
  end_time timestamptz not null,
  buffer_minutes integer not null default 30,
  effective_end_time timestamptz not null,
  duration_hours numeric(5,2) not null check (duration_hours > 0),
  total_amount integer not null check (total_amount >= 0),
  booking_status public.booking_status not null default 'pending_payment',
  payment_status public.payment_status not null default 'unpaid',
  rental_status public.rental_status not null default 'not_picked_up',
  hold_expires_at timestamptz,
  picked_up_at timestamptz,
  returned_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time),
  check (effective_end_time >= end_time)
);

create index idx_bookings_user_id on public.bookings(user_id);
create index idx_bookings_status on public.bookings(booking_status);
create index idx_bookings_schedule on public.bookings(start_time, effective_end_time);
create index idx_bookings_hold_expires_at on public.bookings(hold_expires_at)
  where booking_status = 'pending_payment';

create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

-- 3.8 Booking Items (unit fisik yang dibooking dalam satu transaksi)
create table public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  bike_unit_id uuid not null references public.bike_units(id) on delete restrict,
  bike_id uuid not null references public.bikes(id) on delete restrict,
  unit_code text not null,
  bike_name text not null,
  hourly_rate integer not null check (hourly_rate > 0),
  subtotal integer not null check (subtotal >= 0),
  created_at timestamptz not null default now(),
  unique (booking_id, bike_unit_id)
);

create index idx_booking_items_booking_id on public.booking_items(booking_id);
create index idx_booking_items_bike_unit_id on public.booking_items(bike_unit_id);

-- 3.9 Payments (pembayaran manual + riwayat verifikasi admin)
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  payment_method_id uuid not null references public.payment_methods(id) on delete restrict,
  amount integer not null check (amount >= 0),
  status public.payment_status not null default 'unpaid',
  proof_url text,
  uploaded_at timestamptz,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  rejection_reason text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_payments_booking_id on public.payments(booking_id);
create index idx_payments_status on public.payments(status);

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. ROLE HELPERS (SECURITY DEFINER agar bebas rekursi RLS)
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

-- ----------------------------------------------------------------------------
-- 5. BOOKING ENGINE FUNCTIONS (HOLD 10 MENIT, BUFFER TIME, ANTI DOUBLE BOOKING)
-- ----------------------------------------------------------------------------

-- 5.1 Kedaluwarsakan hold yang melewati batas waktu
create or replace function public.expire_stale_holds()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expired_count integer;
begin
  update public.bookings
  set
    booking_status = 'expired',
    updated_at = now()
  where booking_status = 'pending_payment'
    and hold_expires_at is not null
    and hold_expires_at <= now();

  get diagnostics v_expired_count = row_count;
  return v_expired_count;
end;
$$;

-- 5.2 Generator kode booking unik (contoh: KYH-20261207-A9F2)
create or replace function public.generate_booking_code()
returns text
language plpgsql
as $$
declare
  v_code text;
  v_exists boolean;
begin
  loop
    v_code := 'KYH-' || to_char(now() at time zone 'Asia/Makassar', 'YYYYMMDD') || '-'
      || upper(substring(encode(gen_random_bytes(3), 'hex') from 1 for 4));
    select exists(select 1 from public.bookings where booking_code = v_code) into v_exists;
    exit when not v_exists;
  end loop;
  return v_code;
end;
$$;

-- 5.3 Cek ketersediaan daftar unit untuk jadwal tertentu (memperhitungkan buffer global)
create or replace function public.check_units_availability(
  p_unit_ids uuid[],
  p_start_time timestamptz,
  p_end_time timestamptz
)
returns table (
  bike_unit_id uuid,
  unit_code text,
  is_available boolean,
  conflict_reason text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buffer_minutes integer;
  v_new_effective_end timestamptz;
begin
  if p_end_time <= p_start_time then
    raise exception 'Waktu selesai harus lebih besar dari waktu mulai.';
  end if;

  perform public.expire_stale_holds();

  select buffer_minutes into v_buffer_minutes from public.settings where id = 1;
  v_buffer_minutes := coalesce(v_buffer_minutes, 30);
  v_new_effective_end := p_end_time + make_interval(mins => v_buffer_minutes);

  return query
  select
    u.id as bike_unit_id,
    u.unit_code,
    (
      u.status = 'available'
      and b.is_active = true
      and not exists (
        select 1
        from public.booking_items bi
        join public.bookings bk on bk.id = bi.booking_id
        where bi.bike_unit_id = u.id
          and (
            bk.booking_status in ('pending_verification', 'confirmed')
            or (bk.booking_status = 'pending_payment' and bk.hold_expires_at > now())
          )
          and bk.start_time < v_new_effective_end
          and bk.effective_end_time > p_start_time
      )
    ) as is_available,
    case
      when b.is_active = false then 'Model sepeda tidak aktif'
      when u.status = 'maintenance' then 'Unit sedang dalam perawatan'
      when u.status = 'inactive' then 'Unit tidak aktif'
      when exists (
        select 1
        from public.booking_items bi
        join public.bookings bk on bk.id = bi.booking_id
        where bi.bike_unit_id = u.id
          and (
            bk.booking_status in ('pending_verification', 'confirmed')
            or (bk.booking_status = 'pending_payment' and bk.hold_expires_at > now())
          )
          and bk.start_time < v_new_effective_end
          and bk.effective_end_time > p_start_time
      ) then 'Jadwal bertabrakan dengan pesanan lain atau waktu buffer'
      else null
    end as conflict_reason
  from public.bike_units u
  join public.bikes b on b.id = u.bike_id
  where u.id = any(p_unit_ids);
end;
$$;

-- 5.4 Buat booking + hold sementara secara atomik (row-level lock per unit)
create or replace function public.create_booking_with_hold(
  p_unit_ids uuid[],
  p_start_time timestamptz,
  p_end_time timestamptz,
  p_payment_method_id uuid,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_settings public.settings%rowtype;
  v_duration_hours numeric(5,2);
  v_effective_end timestamptz;
  v_hold_expires_at timestamptz;
  v_distinct_unit_ids uuid[];
  v_locked_count integer;
  v_conflict_ids uuid[];
  v_booking_id uuid;
  v_booking_code text;
  v_total_amount integer := 0;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'UNAUTHORIZED', 'message', 'Silakan login terlebih dahulu.');
  end if;

  if p_unit_ids is null or array_length(p_unit_ids, 1) is null then
    return jsonb_build_object('ok', false, 'error', 'EMPTY_CART', 'message', 'Minimal pilih satu unit sepeda.');
  end if;

  if p_end_time <= p_start_time then
    return jsonb_build_object('ok', false, 'error', 'INVALID_SCHEDULE', 'message', 'Jam selesai harus setelah jam mulai.');
  end if;

  if not exists (
    select 1 from public.payment_methods
    where id = p_payment_method_id and is_active = true
  ) then
    return jsonb_build_object('ok', false, 'error', 'INVALID_PAYMENT_METHOD', 'message', 'Metode pembayaran tidak valid atau tidak aktif.');
  end if;

  select * into v_settings from public.settings where id = 1;
  v_duration_hours := round((extract(epoch from (p_end_time - p_start_time)) / 3600.0)::numeric, 2);

  if v_duration_hours < v_settings.min_rental_hours or v_duration_hours > v_settings.max_rental_hours then
    return jsonb_build_object(
      'ok', false,
      'error', 'INVALID_DURATION',
      'message', format('Durasi sewa harus antara %s sampai %s jam.', v_settings.min_rental_hours, v_settings.max_rental_hours)
    );
  end if;

  -- Bersihkan hold kadaluwarsa terlebih dahulu
  perform public.expire_stale_holds();

  -- Urutkan unit ID secara deterministik lalu kunci baris untuk cegah deadlock & double booking
  select array_agg(distinct uid order by uid)
  into v_distinct_unit_ids
  from unnest(p_unit_ids) as uid;

  perform 1
  from public.bike_units
  where id = any(v_distinct_unit_ids)
  order by id
  for update;

  get diagnostics v_locked_count = row_count;

  if v_locked_count <> array_length(v_distinct_unit_ids, 1) then
    return jsonb_build_object('ok', false, 'error', 'UNIT_NOT_FOUND', 'message', 'Sebagian unit sepeda tidak ditemukan.');
  end if;

  v_effective_end := p_end_time + make_interval(mins => v_settings.buffer_minutes);

  -- Cek ulang status operasional + bentrok jadwal di bawah lock
  select array_agg(u.id)
  into v_conflict_ids
  from public.bike_units u
  join public.bikes b on b.id = u.bike_id
  where u.id = any(v_distinct_unit_ids)
    and (
      u.status <> 'available'
      or b.is_active = false
      or exists (
        select 1
        from public.booking_items bi
        join public.bookings bk on bk.id = bi.booking_id
        where bi.bike_unit_id = u.id
          and (
            bk.booking_status in ('pending_verification', 'confirmed')
            or (bk.booking_status = 'pending_payment' and bk.hold_expires_at > now())
          )
          and bk.start_time < v_effective_end
          and bk.effective_end_time > p_start_time
      )
    );

  if v_conflict_ids is not null and array_length(v_conflict_ids, 1) > 0 then
    return jsonb_build_object(
      'ok', false,
      'error', 'UNIT_CONFLICT',
      'message', 'Sebagian unit tidak tersedia atau jadwal bertabrakan.',
      'conflict_unit_ids', to_jsonb(v_conflict_ids)
    );
  end if;

  -- Hitung total biaya di sisi server (buffer tidak menambah biaya)
  select coalesce(sum(round(b.hourly_rate * v_duration_hours)::integer), 0)
  into v_total_amount
  from public.bike_units u
  join public.bikes b on b.id = u.bike_id
  where u.id = any(v_distinct_unit_ids);

  v_booking_code := public.generate_booking_code();
  v_hold_expires_at := now() + make_interval(mins => v_settings.hold_minutes);

  insert into public.bookings (
    booking_code,
    user_id,
    start_time,
    end_time,
    buffer_minutes,
    effective_end_time,
    duration_hours,
    total_amount,
    booking_status,
    payment_status,
    rental_status,
    hold_expires_at,
    notes
  ) values (
    v_booking_code,
    v_user_id,
    p_start_time,
    p_end_time,
    v_settings.buffer_minutes,
    v_effective_end,
    v_duration_hours,
    v_total_amount,
    'pending_payment',
    'unpaid',
    'not_picked_up',
    v_hold_expires_at,
    p_notes
  )
  returning id into v_booking_id;

  insert into public.booking_items (
    booking_id,
    bike_unit_id,
    bike_id,
    unit_code,
    bike_name,
    hourly_rate,
    subtotal
  )
  select
    v_booking_id,
    u.id,
    b.id,
    u.unit_code,
    b.name,
    b.hourly_rate,
    round(b.hourly_rate * v_duration_hours)::integer
  from public.bike_units u
  join public.bikes b on b.id = u.bike_id
  where u.id = any(v_distinct_unit_ids);

  insert into public.payments (
    booking_id,
    payment_method_id,
    amount,
    status
  ) values (
    v_booking_id,
    p_payment_method_id,
    v_total_amount,
    'unpaid'
  );

  return jsonb_build_object(
    'ok', true,
    'booking_id', v_booking_id,
    'booking_code', v_booking_code,
    'hold_expires_at', v_hold_expires_at,
    'total_amount', v_total_amount
  );
end;
$$;

-- 5.5 Pembatalan booking mandiri pelanggan (batas maksimal 1 jam sejak dibuat)
create or replace function public.cancel_customer_booking(
  p_booking_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_cancel_window integer;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'UNAUTHORIZED', 'message', 'Silakan login terlebih dahulu.');
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id and user_id = v_user_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND', 'message', 'Pesanan tidak ditemukan.');
  end if;

  if v_booking.booking_status in ('cancelled', 'expired', 'rejected') then
    return jsonb_build_object('ok', false, 'error', 'ALREADY_CLOSED', 'message', 'Pesanan sudah tidak aktif.');
  end if;

  if v_booking.rental_status <> 'not_picked_up' then
    return jsonb_build_object('ok', false, 'error', 'RENTAL_STARTED', 'message', 'Pesanan yang sudah diambil tidak dapat dibatalkan.');
  end if;

  select cancel_window_minutes into v_cancel_window from public.settings where id = 1;
  v_cancel_window := coalesce(v_cancel_window, 60);

  if now() > v_booking.created_at + make_interval(mins => v_cancel_window) then
    return jsonb_build_object(
      'ok', false,
      'error', 'CANCEL_WINDOW_EXCEEDED',
      'message', format('Batas waktu pembatalan (%s menit sejak pemesanan) telah terlewati.', v_cancel_window)
    );
  end if;

  update public.bookings
  set
    booking_status = 'cancelled',
    cancelled_at = now(),
    cancellation_reason = nullif(trim(coalesce(p_reason, '')), ''),
    updated_at = now()
  where id = v_booking.id;

  return jsonb_build_object('ok', true, 'booking_id', v_booking.id);
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.bikes enable row level security;
alter table public.bike_units enable row level security;
alter table public.payment_methods enable row level security;
alter table public.settings enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;
alter table public.payments enable row level security;

-- Profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

create policy "Users can update own profile without changing role"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_user_role());

create policy "Admins can manage all profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- Categories
create policy "Public can read active categories"
  on public.categories for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- Bikes
create policy "Public can read active bikes"
  on public.bikes for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage bikes"
  on public.bikes for all
  using (public.is_admin())
  with check (public.is_admin());

-- Bike Units
create policy "Public can read bike units"
  on public.bike_units for select
  using (status <> 'inactive' or public.is_admin());

create policy "Admins can manage bike units"
  on public.bike_units for all
  using (public.is_admin())
  with check (public.is_admin());

-- Payment Methods
create policy "Public can read active payment methods"
  on public.payment_methods for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage payment methods"
  on public.payment_methods for all
  using (public.is_admin())
  with check (public.is_admin());

-- Settings
create policy "Public can read global settings"
  on public.settings for select
  using (true);

create policy "Admins can update global settings"
  on public.settings for update
  using (public.is_admin())
  with check (public.is_admin());

-- Bookings
create policy "Customers can view own bookings"
  on public.bookings for select
  using (user_id = auth.uid() or public.is_admin());

create policy "Admins can manage all bookings"
  on public.bookings for all
  using (public.is_admin())
  with check (public.is_admin());

-- Booking Items
create policy "Customers can view own booking items"
  on public.booking_items for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.bookings bk
      where bk.id = booking_items.booking_id
        and bk.user_id = auth.uid()
    )
  );

create policy "Admins can manage all booking items"
  on public.booking_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- Payments
create policy "Customers can view own payments"
  on public.payments for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.bookings bk
      where bk.id = payments.booking_id
        and bk.user_id = auth.uid()
    )
  );

create policy "Customers can upload payment proof for own unpaid booking"
  on public.payments for update
  using (
    exists (
      select 1 from public.bookings bk
      where bk.id = payments.booking_id
        and bk.user_id = auth.uid()
        and bk.booking_status = 'pending_payment'
    )
  )
  with check (
    status in ('unpaid', 'pending_verification')
    and verified_by is null
    and verified_at is null
  );

create policy "Admins can manage all payments"
  on public.payments for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. STORAGE BUCKETS & POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('bike-images', 'bike-images', true),
  ('payment-qris', 'payment-qris', true),
  ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

create policy "Public read bike images and QRIS"
  on storage.objects for select
  using (bucket_id in ('bike-images', 'payment-qris'));

create policy "Admins manage bike images and QRIS"
  on storage.objects for all
  using (bucket_id in ('bike-images', 'payment-qris') and public.is_admin())
  with check (bucket_id in ('bike-images', 'payment-qris') and public.is_admin());

create policy "Customers upload own payment proofs"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Customers and admins read payment proofs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
