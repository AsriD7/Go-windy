-- ============================================================================
-- Migrasi 9: Grant DELETE untuk tabel notifications
-- ============================================================================
-- deleteBroadcastAction berjalan dengan sesi 'authenticated'. Migrasi 7/8
-- hanya memberi SELECT/INSERT/UPDATE, sehingga DELETE ditolak dan broadcast
-- tidak benar-benar terhapus. Migrasi ini menambahkan grant DELETE (idempoten).

grant select, insert, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
