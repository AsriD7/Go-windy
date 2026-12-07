-- ============================================================================
-- Migrasi 3: Grant hak akses tabel & fungsi ke role anon dan authenticated
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- Akses baca publik (katalog, unit, metode bayar, pengaturan)
grant select on public.categories to anon, authenticated;
grant select on public.bikes to anon, authenticated;
grant select on public.bike_units to anon, authenticated;
grant select on public.payment_methods to anon, authenticated;
grant select on public.settings to anon, authenticated;

-- Akses pengguna terautentikasi (dibatasi lebih lanjut oleh kebijakan RLS)
grant select, update on public.profiles to authenticated;
grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.bikes to authenticated;
grant insert, update, delete on public.bike_units to authenticated;
grant insert, update, delete on public.payment_methods to authenticated;
grant update on public.settings to authenticated;
grant select, insert, update, delete on public.bookings to authenticated;
grant select, insert, update, delete on public.booking_items to authenticated;
grant select, insert, update, delete on public.payments to authenticated;

-- Eksekusi fungsi RPC
grant execute on function public.expire_stale_holds() to anon, authenticated;
grant execute on function public.check_units_availability(uuid[], timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.create_booking_with_hold(uuid[], timestamptz, timestamptz, uuid, text) to authenticated;
grant execute on function public.cancel_customer_booking(uuid, text) to authenticated;
grant execute on function public.submit_payment_proof(uuid, text, text) to authenticated;
