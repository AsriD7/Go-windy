-- ============================================================================
-- Migrasi 8: Perbaikan grant tabel notifications
-- ============================================================================
-- Broadcast admin dijalankan dengan sesi 'authenticated' dan melakukan INSERT
-- ke public.notifications. Migrasi 7 hanya memberi SELECT/UPDATE sehingga
-- insert gagal. Migrasi ini menambahkan grant INSERT (idempoten).

grant select, insert, update on public.notifications to authenticated;
grant all on public.notifications to service_role;

-- Pastikan policy admin mencakup INSERT (for all sudah mencakup, tetapi
-- dibuat ulang agar aman bila sebelumnya terlewat).
drop policy if exists "Admins can manage all notifications" on public.notifications;
create policy "Admins can manage all notifications"
  on public.notifications for all
  using (public.is_admin())
  with check (public.is_admin());
