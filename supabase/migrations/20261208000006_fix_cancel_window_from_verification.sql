-- ============================================================================
-- Migrasi 6 (fix): Jendela pembatalan mandiri dihitung dari waktu verifikasi
-- ============================================================================
-- Masalah: cancel_customer_booking menghitung batas pembatalan dari
-- bookings.created_at. Untuk pesanan yang sudah dibayar dan diverifikasi admin,
-- verifikasi hampir selalu terjadi setelah jendela (mis. 60 menit) lewat,
-- sehingga pembatalan selalu ditolak CANCEL_WINDOW_EXCEEDED. Booking tetap
-- 'confirmed' dan sepeda tampak tersangkut karena ketersediaan dihitung live
-- dari booking berstatus confirmed/pending_verification.
--
-- Perbaikan: untuk booking 'confirmed', dasar perhitungan jendela adalah
-- payments.verified_at (waktu admin memverifikasi pembayaran). Untuk status
-- lain, tetap memakai bookings.created_at. Nilai jendela tetap diambil dari
-- settings.cancel_window_minutes sehingga tetap dapat diatur admin.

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
  v_window_start timestamptz;
  v_verified_at timestamptz;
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

  -- Dasar jendela: waktu verifikasi pembayaran untuk booking terkonfirmasi,
  -- selain itu waktu pembuatan pesanan.
  if v_booking.booking_status = 'confirmed' then
    select p.verified_at into v_verified_at
    from public.payments p
    where p.booking_id = v_booking.id
      and p.verified_at is not null
    order by p.verified_at desc
    limit 1;

    v_window_start := coalesce(v_verified_at, v_booking.created_at);
  else
    v_window_start := v_booking.created_at;
  end if;

  if now() > v_window_start + make_interval(mins => v_cancel_window) then
    return jsonb_build_object(
      'ok', false,
      'error', 'CANCEL_WINDOW_EXCEEDED',
      'message', format('Batas waktu pembatalan (%s menit) telah terlewati.', v_cancel_window)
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

grant execute on function public.cancel_customer_booking(uuid, text) to authenticated;
