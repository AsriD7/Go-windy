-- ============================================================================
-- Migrasi 5: Model ketersediaan berbasis STOK (tanpa unit fisik)
-- ============================================================================
-- Perubahan konsep:
--   * bikes.stock = jumlah unit sepeda yang tersedia untuk model tsb.
--   * Ketersediaan = stock - jumlah yang sudah dibooking (overlap jadwal).
--   * bike_units tidak lagi dipakai untuk booking (dibiarkan untuk kompatibilitas).

-- 1. Tambah kolom stok di bikes
alter table public.bikes
  add column if not exists stock integer not null default 1;

alter table public.bikes
  drop constraint if exists bikes_stock_non_negative;
alter table public.bikes
  add constraint bikes_stock_non_negative check (stock >= 0);

-- 2. Longgarkan booking_items agar tidak wajib unit fisik, tambah quantity
--    (bike_unit_id dibuat nullable; diisi null untuk booking berbasis stok)
alter table public.booking_items
  alter column bike_unit_id drop not null;

alter table public.booking_items
  alter column unit_code drop not null;

alter table public.booking_items
  add column if not exists quantity integer not null default 1;

-- 3. RPC cek ketersediaan berbasis stok
--    p_items: [{"bike_id": "uuid", "quantity": 2}, ...]
create or replace function public.check_bikes_availability(
  p_items jsonb,
  p_start_time timestamptz,
  p_end_time timestamptz
)
returns table (
  bike_id uuid,
  stock integer,
  booked integer,
  requested integer,
  remaining integer,
  is_available boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buffer_minutes integer;
  v_effective_end timestamptz;
begin
  if p_end_time <= p_start_time then
    raise exception 'Waktu selesai harus lebih besar dari waktu mulai.';
  end if;

  perform public.expire_stale_holds();

  select buffer_minutes into v_buffer_minutes from public.settings where id = 1;
  v_buffer_minutes := coalesce(v_buffer_minutes, 30);
  v_effective_end := p_end_time + make_interval(mins => v_buffer_minutes);

  return query
  with req as (
    select
      (elem ->> 'bike_id')::uuid as bike_id,
      greatest(1, coalesce((elem ->> 'quantity')::integer, 1)) as requested
    from jsonb_array_elements(p_items) as elem
  ),
  booked as (
    select
      r.bike_id,
      coalesce(agg.booked_qty, 0)::integer as booked_qty
    from req r
    left join (
      select
        bi.bike_id,
        sum(bi.quantity) as booked_qty
      from public.booking_items bi
      join public.bookings bk on bk.id = bi.booking_id
      where (
        bk.booking_status in ('pending_verification', 'confirmed')
        or (bk.booking_status = 'pending_payment' and bk.hold_expires_at > now())
      )
        and bk.start_time < v_effective_end
        and bk.effective_end_time > p_start_time
      group by bi.bike_id
    ) agg on agg.bike_id = r.bike_id
  )
  select
    r.bike_id,
    b.stock,
    coalesce(bk.booked_qty, 0) as booked,
    r.requested,
    greatest(b.stock - coalesce(bk.booked_qty, 0), 0) as remaining,
    (b.is_active = true and b.stock - coalesce(bk.booked_qty, 0) >= r.requested) as is_available
  from req r
  join public.bikes b on b.id = r.bike_id
  left join booked bk on bk.bike_id = r.bike_id;
end;
$$;

-- 4. RPC buat booking berbasis stok (atomik)
create or replace function public.create_booking_with_stock(
  p_items jsonb,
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
  v_bike_ids uuid[];
  v_locked integer;
  v_conflicts jsonb;
  v_booking_id uuid;
  v_booking_code text;
  v_total_amount integer := 0;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'UNAUTHORIZED', 'message', 'Silakan login terlebih dahulu.');
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('ok', false, 'error', 'EMPTY_CART', 'message', 'Minimal pilih satu sepeda.');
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
      'ok', false, 'error', 'INVALID_DURATION',
      'message', format('Durasi sewa harus antara %s sampai %s jam.', v_settings.min_rental_hours, v_settings.max_rental_hours)
    );
  end if;

  perform public.expire_stale_holds();

  -- Kunci baris bikes untuk cegah race condition
  select array_agg(distinct (elem ->> 'bike_id')::uuid)
  into v_bike_ids
  from jsonb_array_elements(p_items) as elem;

  perform 1 from public.bikes where id = any(v_bike_ids) order by id for update;
  get diagnostics v_locked = row_count;
  if v_locked <> array_length(v_bike_ids, 1) then
    return jsonb_build_object('ok', false, 'error', 'BIKE_NOT_FOUND', 'message', 'Sebagian sepeda tidak ditemukan.');
  end if;

  v_effective_end := p_end_time + make_interval(mins => v_settings.buffer_minutes);

  -- Cek stok di bawah lock
  select jsonb_agg(jsonb_build_object('bike_id', c.bike_id, 'remaining', c.remaining, 'requested', c.requested))
  into v_conflicts
  from public.check_bikes_availability(p_items, p_start_time, p_end_time) c
  where c.is_available = false;

  if v_conflicts is not null and jsonb_array_length(v_conflicts) > 0 then
    return jsonb_build_object(
      'ok', false, 'error', 'STOCK_CONFLICT',
      'message', 'Stok sepeda tidak mencukupi pada jadwal tersebut.',
      'conflicts', v_conflicts
    );
  end if;

  -- Hitung total
  select coalesce(sum(round(b.hourly_rate * v_duration_hours)::integer * req.quantity), 0)
  into v_total_amount
  from (
    select (elem ->> 'bike_id')::uuid as bike_id,
           greatest(1, coalesce((elem ->> 'quantity')::integer, 1)) as quantity
    from jsonb_array_elements(p_items) as elem
  ) req
  join public.bikes b on b.id = req.bike_id;

  v_booking_code := public.generate_booking_code();
  v_hold_expires_at := now() + make_interval(mins => v_settings.hold_minutes);

  insert into public.bookings (
    booking_code, user_id, start_time, end_time, buffer_minutes,
    effective_end_time, duration_hours, total_amount,
    booking_status, payment_status, rental_status, hold_expires_at, notes
  ) values (
    v_booking_code, v_user_id, p_start_time, p_end_time, v_settings.buffer_minutes,
    v_effective_end, v_duration_hours, v_total_amount,
    'pending_payment', 'unpaid', 'not_picked_up', v_hold_expires_at, p_notes
  )
  returning id into v_booking_id;

  insert into public.booking_items (
    booking_id, bike_id, unit_code, bike_name, hourly_rate, subtotal, quantity
  )
  select
    v_booking_id, b.id, null, b.name, b.hourly_rate,
    round(b.hourly_rate * v_duration_hours)::integer * req.quantity,
    req.quantity
  from (
    select (elem ->> 'bike_id')::uuid as bike_id,
           greatest(1, coalesce((elem ->> 'quantity')::integer, 1)) as quantity
    from jsonb_array_elements(p_items) as elem
  ) req
  join public.bikes b on b.id = req.bike_id;

  insert into public.payments (booking_id, payment_method_id, amount, status)
  values (v_booking_id, p_payment_method_id, v_total_amount, 'unpaid');

  return jsonb_build_object(
    'ok', true,
    'booking_id', v_booking_id,
    'booking_code', v_booking_code,
    'hold_expires_at', v_hold_expires_at,
    'total_amount', v_total_amount
  );
end;
$$;

grant execute on function public.check_bikes_availability(jsonb, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.create_booking_with_stock(jsonb, timestamptz, timestamptz, uuid, text) to authenticated;
