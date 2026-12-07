-- ============================================================================
-- Migrasi 2: RPC submit_payment_proof untuk sinkronisasi atomik bukti bayar
-- ============================================================================

create or replace function public.submit_payment_proof(
  p_booking_id uuid,
  p_proof_url text,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_payment_id uuid;
  v_clean_url text := nullif(trim(coalesce(p_proof_url, '')), '');
  v_clean_notes text := nullif(trim(coalesce(p_notes, '')), '');
begin
  if v_user_id is null then
    return jsonb_build_object(
      'ok', false,
      'error', 'UNAUTHORIZED',
      'message', 'Silakan login terlebih dahulu.'
    );
  end if;

  if v_clean_url is null then
    return jsonb_build_object(
      'ok', false,
      'error', 'MISSING_PROOF',
      'message', 'Path bukti pembayaran wajib diisi.'
    );
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id and user_id = v_user_id
  for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'error', 'NOT_FOUND',
      'message', 'Pesanan tidak ditemukan.'
    );
  end if;

  if v_booking.booking_status = 'pending_payment' then
    if v_booking.hold_expires_at is not null and v_booking.hold_expires_at <= now() then
      update public.bookings
      set
        booking_status = 'expired',
        updated_at = now()
      where id = v_booking.id;

      return jsonb_build_object(
        'ok', false,
        'error', 'HOLD_EXPIRED',
        'message', 'Batas waktu pembayaran (hold) telah habis. Silakan buat pesanan baru.'
      );
    end if;
  elsif v_booking.booking_status <> 'pending_verification' then
    return jsonb_build_object(
      'ok', false,
      'error', 'INVALID_STATUS',
      'message', 'Bukti pembayaran tidak dapat diunggah untuk status pesanan saat ini.'
    );
  end if;

  select id into v_payment_id
  from public.payments
  where booking_id = v_booking.id
  order by created_at desc
  limit 1
  for update;

  if v_payment_id is null then
    return jsonb_build_object(
      'ok', false,
      'error', 'PAYMENT_NOT_FOUND',
      'message', 'Data pembayaran untuk pesanan ini tidak ditemukan.'
    );
  end if;

  update public.payments
  set
    proof_url = v_clean_url,
    uploaded_at = now(),
    status = 'pending_verification',
    notes = coalesce(v_clean_notes, notes),
    rejection_reason = null,
    updated_at = now()
  where id = v_payment_id;

  update public.bookings
  set
    booking_status = 'pending_verification',
    payment_status = 'pending_verification',
    updated_at = now()
  where id = v_booking.id;

  return jsonb_build_object(
    'ok', true,
    'booking_id', v_booking.id,
    'payment_id', v_payment_id,
    'proof_url', v_clean_url
  );
end;
$$;
