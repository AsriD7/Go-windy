-- ============================================================================
-- Seeder Akun Admin & User Tes â€” Sistem Penyewaan Sepeda (Kayuh)
-- Jalankan di Supabase SQL Editor (aman dijalankan berulang kali / idempoten)
-- ============================================================================

do $$
declare
  v_admin_id uuid := '11111111-1111-4111-8111-111111111111';
  v_user_id  uuid := '22222222-2222-4222-8222-222222222222';
begin
  -- 1. Buat akun Admin (admin@kayuh.id / Admin12345!)
  if not exists (select 1 from auth.users where email = 'admin@kayuh.id') then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token,
      phone_change,
      phone_change_token,
      email_change_token_current,
      reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_admin_id,
      'authenticated',
      'authenticated',
      'admin@kayuh.id',
      crypt('Admin12345!', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Admin Kayuh","phone":"081234567890"}'::jsonb,
      now(),
      now(),
      '', '', '', '', '', '', '', ''
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_admin_id,
      jsonb_build_object(
        'sub', v_admin_id::text,
        'email', 'admin@kayuh.id',
        'email_verified', true,
        'phone_verified', false
      ),
      'email',
      v_admin_id::text,
      now(),
      now(),
      now()
    );
  else
    select id into v_admin_id from auth.users where email = 'admin@kayuh.id' limit 1;
  end if;

  -- Pastikan profil Admin berstatus role = 'admin'
  insert into public.profiles (id, full_name, phone, role)
  values (v_admin_id, 'Admin Kayuh', '081234567890', 'admin')
  on conflict (id) do update
    set full_name = excluded.full_name,
        phone     = excluded.phone,
        role      = 'admin';

  -- 2. Buat akun Customer Tes (user@kayuh.id / User12345!)
  if not exists (select 1 from auth.users where email = 'user@kayuh.id') then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token,
      phone_change,
      phone_change_token,
      email_change_token_current,
      reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      'user@kayuh.id',
      crypt('User12345!', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Budi Santoso","phone":"082198765432"}'::jsonb,
      now(),
      now(),
      '', '', '', '', '', '', '', ''
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object(
        'sub', v_user_id::text,
        'email', 'user@kayuh.id',
        'email_verified', true,
        'phone_verified', false
      ),
      'email',
      v_user_id::text,
      now(),
      now(),
      now()
    );
  else
    select id into v_user_id from auth.users where email = 'user@kayuh.id' limit 1;
  end if;

  -- Pastikan profil Customer berstatus role = 'customer'
  insert into public.profiles (id, full_name, phone, role)
  values (v_user_id, 'Budi Santoso', '082198765432', 'customer')
  on conflict (id) do update
    set full_name = excluded.full_name,
        phone     = excluded.phone,
        role      = 'customer';
end $$;
