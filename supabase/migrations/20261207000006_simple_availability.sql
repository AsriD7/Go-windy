-- ============================================================================
-- Migrasi 6: Ketersediaan sederhana (tanpa stok, tanpa kuantitas)
-- ============================================================================
-- Satu sepeda (model) dianggap tersedia jika TIDAK ada booking aktif yang
-- jadwalnya overlap dengan rentang yang diminta (termasuk buffer).

-- 1. Hapus kewajiban stok/kuantitas (kolom dibiarkan untuk kompatibilitas)
--    booking_items.quantity tidak dipakai lagi; diset default 1.

-- 2. Cek ketersediaan per sepeda
create or replace function public.check_bike_availability(
  p_bike_ids uuid[],
  p_start_time timestamptz,
  p_end_time timestamptz
)
returns table (
  bike_id uuid,
  is_available boolean,
  conflict_reason text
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
  select
    b.id as bike_id,
    (
      b.is_active = true
      and not exists (
        select 1
        from public.booking_items bi
        join public.bookings bk on bk.id = bi.booking_id
        where bi.bike_id = b.id
          and (
            bk.booking_status in ('pending_verification', 'confirmed')
            or (bk.booking_status = 'pending_payment' and bk.hold_expires_at > now())
          )
          and bk.start_time < v_effective_end
          and bk.effective_end_time > p_start_time
      )
    ) as is_available,
    case
      when b.is_active = false then 'Sepeda tidak aktif'
      when exists (
        select 1
        from public.booking_items bi
        join public.bookings bk on bk.id = bi.booking_id
        where bi.bike_id = b.id
          and (
            bk.booking_status in ('pending_verification', 'confirmed')
            or (bk.booking_status = 'pending_payment' and bk.hold_expires_at > now())
          )
          and bk.start_time < v_effective_end
          and bk.effective_end_time > p_start_time
      ) then 'Sudah ada booking pada jam tersebut'
      else null
    end as conflict_reason
  from public.bikes b
  where b.id = any(p_bike_ids);
end;
$$;

-- 3. Buat booking (tanpa stok), atomik dengan lock per sepeda
create or replace function public.create_booking_simple(
  p_bike_ids uuid[],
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
  v_distinct uuid[];
  v_locked integer;
  v_conflicts uuid[];
  v_booking_id uuid;
  v_booking_code text;
  v_total_amount integer := 0;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'UNAUTHORIZED', 'message', 'Silakan login terlebih dahulu.');
  end if;

  if p_bike_ids is null or array_length(p_bike_ids, 1) is null then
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

  select array_agg(distinct uid order by uid) into v_distinct
  from unnest(p_bike_ids) as uid;

  perform 1 from public.bikes where id = any(v_distinct) order by id for update;
  get diagnostics v_locked = row_count;
  if v_locked <> array_length(v_distinct, 1) then
    return jsonb_build_object('ok', false, 'error', 'BIKE_NOT_FOUND', 'message', 'Sebagian sepeda tidak ditemukan.');
  end if;

  v_effective_end := p_end_time + make_interval(mins => v_settings.buffer_minutes);

  select array_agg(c.bike_id) into v_conflicts
  from public.check_bike_availability(v_distinct, p_start_time, p_end_time) c
  where c.is_available = false;

  if v_conflicts is not null and array_length(v_conflicts, 1) > 0 then
    return jsonb_build_object(
      'ok', false, 'error', 'BIKE_CONFLICT',
      'message', 'Sebagian sepeda sudah dibooking pada jadwal tersebut.',
      'conflict_bike_ids', to_jsonb(v_conflicts)
    );
  end if;

  select coalesce(sum(round(b.hourly_rate * v_duration_hours)::integer), 0)
  into v_total_amount
  from public.bikes b
  where b.id = any(v_distinct);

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
    booking_id, bike_unit_id, bike_id, unit_code, bike_name, hourly_rate, subtotal, quantity
  )
  select
    v_booking_id, null, b.id, null, b.name, b.hourly_rate,
    round(b.hourly_rate * v_duration_hours)::integer,
    1
  from public.bikes b
  where b.id = any(v_distinct);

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

grant execute on function public.check_bike_availability(uuid[], timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.create_booking_simple(uuid[], timestamptz, timestamptz, uuid, text) to authenticated;
