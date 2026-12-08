-- ============================================================================
-- Migrasi 9: Hapus model legacy per-unit (digantikan model stok)
-- ============================================================================
-- Model per-unit (bike_units / check_units_availability /
-- create_booking_with_hold) sudah tidak dipakai aplikasi. Booking sekarang
-- memakai bikes.stock + booking_items.quantity.
--
-- Catatan: kolom booking_items.unit_code TETAP dipertahankan karena masih
-- dipakai sebagai label di UI (detail booking & admin).
--
-- Idempoten: aman dijalankan ulang.

do $$
declare
  r regprocedure;
begin
  for r in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'check_units_availability',
        'create_booking_with_hold',
        'create_booking_simple'
      )
  loop
    execute 'drop function ' || r || ' cascade';
  end loop;
end $$;

alter table if exists public.booking_items drop column if exists bike_unit_id;

drop table if exists public.bike_units;

drop type if exists public.unit_status;
