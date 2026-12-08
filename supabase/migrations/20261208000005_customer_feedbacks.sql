-- ============================================================================
-- Migrasi: Feedback & Keluhan Pelanggan
-- ============================================================================

create table if not exists public.customer_feedbacks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  booking_id uuid references public.bookings(id) on delete set null,
  category text not null default 'complaint'
    check (category in ('unit', 'service', 'app', 'suggestion', 'complaint')),
  rating smallint
    check (rating is null or (rating >= 1 and rating <= 5)),
  message text not null,
  status text not null default 'new'
    check (status in ('new', 'reviewed', 'resolved')),
  admin_note text,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_feedbacks_user_id on public.customer_feedbacks (user_id);
create index if not exists idx_customer_feedbacks_booking_id on public.customer_feedbacks (booking_id);
create index if not exists idx_customer_feedbacks_status_created on public.customer_feedbacks (status, created_at desc);

drop trigger if exists trg_customer_feedbacks_updated_at on public.customer_feedbacks;
create trigger trg_customer_feedbacks_updated_at
  before update on public.customer_feedbacks
  for each row execute function public.set_updated_at();

-- Aktifkan RLS & kebijakan akses
alter table public.customer_feedbacks enable row level security;

drop policy if exists "Customers can insert own feedback" on public.customer_feedbacks;
create policy "Customers can insert own feedback"
  on public.customer_feedbacks
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Customers and admins can view feedback" on public.customer_feedbacks;
create policy "Customers and admins can view feedback"
  on public.customer_feedbacks
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admins can update feedback" on public.customer_feedbacks;
create policy "Admins can update feedback"
  on public.customer_feedbacks
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete feedback" on public.customer_feedbacks;
create policy "Admins can delete feedback"
  on public.customer_feedbacks
  for delete
  to authenticated
  using (public.is_admin());

-- Hak akses role
grant select, insert, update, delete on public.customer_feedbacks to authenticated;
grant all privileges on public.customer_feedbacks to service_role;
