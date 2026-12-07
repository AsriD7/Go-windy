-- Perbaikan: generate_booking_code() gagal dengan
-- "function gen_random_bytes(integer) does not exist" karena pgcrypto
-- berada di schema `extensions` (Supabase) sehingga tidak ditemukan
-- lewat search_path fungsi.
--
-- Solusi: hindari ketergantungan pada pgcrypto dan gunakan
-- gen_random_uuid() yang merupakan fungsi bawaan PostgreSQL 13+.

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
      || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
    select exists(select 1 from public.bookings where booking_code = v_code) into v_exists;
    exit when not v_exists;
  end loop;
  return v_code;
end;
$$;
