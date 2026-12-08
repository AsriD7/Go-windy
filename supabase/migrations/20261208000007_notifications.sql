-- ============================================================================
-- Migrasi 7: Notifikasi pelanggan
-- ============================================================================
-- Menyimpan notifikasi per-pelanggan: hasil verifikasi pembayaran (otomatis
-- via trigger) dan broadcast informasi global dari admin. Broadcast dibuat
-- satu baris per pelanggan agar status 'dibaca' terlacak per user.

-- 1. Tabel notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'system'
    check (type in ('payment_verified', 'payment_rejected', 'broadcast', 'system')),
  title text not null,
  message text not null,
  booking_id uuid references public.bookings(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id
  on public.notifications(user_id, created_at desc);
create index if not exists idx_notifications_unread
  on public.notifications(user_id)
  where is_read = false;

-- 2. RLS
alter table public.notifications enable row level security;

drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications"
  on public.notifications for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Admins can manage all notifications" on public.notifications;
create policy "Admins can manage all notifications"
  on public.notifications for all
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Trigger: buat notifikasi saat status pembayaran berubah
create or replace function public.notify_booking_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.booking_status = old.booking_status then
    return new;
  end if;

  if new.booking_status = 'confirmed' then
    insert into public.notifications (user_id, type, title, message, booking_id)
    values (
      new.user_id,
      'payment_verified',
      'Pembayaran terverifikasi',
      format('Pembayaran untuk pesanan %s telah diverifikasi admin. Sepeda siap diambil sesuai jadwal.', new.booking_code),
      new.id
    );
  elsif new.booking_status = 'rejected' then
    insert into public.notifications (user_id, type, title, message, booking_id)
    values (
      new.user_id,
      'payment_rejected',
      'Pembayaran ditolak',
      format('Bukti pembayaran untuk pesanan %s ditolak. Silakan unggah ulang bukti pembayaran yang valid.', new.booking_code),
      new.id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_booking_status on public.bookings;
create trigger trg_notify_booking_status
  after update on public.bookings
  for each row execute function public.notify_booking_status_change();

-- 4. Grant
grant select, insert, update on public.notifications to authenticated;
grant all on public.notifications to service_role;
