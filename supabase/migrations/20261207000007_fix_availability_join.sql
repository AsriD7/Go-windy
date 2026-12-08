-- ============================================================================
-- Migrasi 7: Perbaikan bug cek ketersediaan (false conflict)
-- ============================================================================
-- Bug pada check_bikes_availability (migrasi 5): filter status & jadwal
-- ditaruh di LEFT JOIN bookings, sehingga SUM(booking_items.quantity) tetap
-- menghitung SEMUA item milik sepeda (termasuk booking lama, batal, expired,
-- atau beda tanggal). Akibatnya sepeda selalu dianggap "sudah dibooking".
--
-- Perbaikan: agregasi hanya menghitung booking_items yang benar-benar
-- terhubung ke booking aktif (pending_verification / confirmed / pending_payment
-- yang hold-nya belum habis) DAN jadwalnya overlap.
--
-- Migrasi ini idempoten: aman dijalankan ulang.

-- 1. Versi stock-aware (pengganti buggy check_bikes_availability)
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

grant execute on function public.check_bikes_availability(jsonb, timestamptz, timestamptz) to anon, authenticated;

-- 2. Versi per-sepeda (dipakai aplikasi) sebagai wrapper di atas versi
--    stock-aware, supaya hasil cek konsisten dengan proses pembuatan booking.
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
begin
  return query
  select
    c.bike_id,
    c.is_available,
    case
      when c.is_available then null
      when b.is_active = false then 'Sepeda tidak aktif'
      else 'Sudah ada booking pada jam tersebut'
    end as conflict_reason
  from public.check_bikes_availability(
    (
      select jsonb_agg(jsonb_build_object('bike_id', uid, 'quantity', 1))
      from (select distinct uid from unnest(p_bike_ids) as uid) distinct_ids
    ),
    p_start_time,
    p_end_time
  ) c
  join public.bikes b on b.id = c.bike_id;
end;
$$;

grant execute on function public.check_bike_availability(uuid[], timestamptz, timestamptz) to anon, authenticated;
