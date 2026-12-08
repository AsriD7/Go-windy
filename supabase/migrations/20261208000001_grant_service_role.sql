-- ============================================================================
-- Migrasi 8: Grant standar untuk role service_role
-- ============================================================================
-- Sebelumnya service_role hanya punya REFERENCES/TRIGGER/TRUNCATE sehingga
-- PostgREST mengembalikan 403 "permission denied" saat memakai service key
-- (mis. scripts/db-check.mjs). Tambahkan grant standar Supabase.

grant usage on schema public to service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all functions in schema public to service_role;

alter default privileges in schema public grant all privileges on tables to service_role;
alter default privileges in schema public grant all privileges on sequences to service_role;
alter default privileges in schema public grant all privileges on functions to service_role;
