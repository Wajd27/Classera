-- ============================================================================
-- Template: application role for Classera web (NOBYPASSRLS)
-- Run as a superuser AFTER schema + database/policies/rls_policies.sql
--
-- 1. Replace CHANGE_ME_STRONG_PASSWORD and classera (database name) if needed.
-- 2. If tables are owned by multiple roles, adjust GRANTs / DEFAULT PRIVILEGES
--    for each owner that creates future objects.
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'classera_app') THEN
        CREATE ROLE classera_app LOGIN PASSWORD 'CHANGE_ME_STRONG_PASSWORD' NOBYPASSRLS;
    END IF;
END
$$;

-- Database: replace "classera" if your DB name differs
GRANT CONNECT ON DATABASE classera TO classera_app;

GRANT USAGE ON SCHEMA public TO classera_app;
GRANT USAGE ON SCHEMA auth TO classera_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO classera_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO classera_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth TO classera_app;

-- Objects created later by the role running this script (often superuser)
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO classera_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO classera_app;

-- Verify: should show rolcanlogin = true, rolbypassrls = false
-- SELECT rolname, rolcanlogin, rolbypassrls FROM pg_roles WHERE rolname = 'classera_app';
