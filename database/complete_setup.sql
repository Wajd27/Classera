-- ============================================================================
-- Classera Database - Complete Setup (Run in pgAdmin)
-- This will drop and recreate everything cleanly
-- ============================================================================

-- Drop database and recreate (WARNING: This deletes all data!)
-- Run these commands in PostgreSQL (not classera database)
-- DROP DATABASE IF EXISTS classera;
-- CREATE DATABASE classera;

-- If you're already in classera database, just drop the schema:
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

-- Grant permissions
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;

\echo '========================================';
\echo 'Starting Classera Database Setup';
\echo '========================================';
\echo '';

-- ============================================================================
-- STEP 1: Load schema files
-- ============================================================================

\echo 'Step 1/8: Loading core tables...';
\ir 'schema/01_core_tables.sql'

\echo 'Step 2/8: Loading user tables...';
\ir 'schema/02_user_tables.sql'

\echo 'Step 3/8: Loading educational tables...';
\ir 'schema/03_educational_tables.sql'

\echo 'Step 4/8: Loading assessment tables...';
\ir 'schema/04_assessment_tables.sql'

\echo 'Step 5/8: Loading accounting tables...';
\ir 'schema/05_accounting_tables.sql'

\echo 'Step 6/8: Loading promotional tables...';
\ir 'schema/06_promotional_tables.sql'

\echo 'Step 7/8: Loading indexes...';
\ir 'schema/07_indexes.sql'

\echo 'Step 8/8: Loading essential tables...';
\ir 'schema/08_essential_tables.sql'

\echo '';
\echo 'Schema files loaded successfully!';
\echo '';

-- ============================================================================
-- STEP 2: Apply RLS Policies
-- ============================================================================

\echo 'Applying RLS policies...';
\ir 'policies/rls_policies.sql'
\ir 'policies/rls_policies_essential.sql'

\echo '';
\echo 'RLS policies applied!';
\echo '';

-- ============================================================================
-- STEP 3: Load seed data
-- ============================================================================

\echo 'Loading seed data...';
\ir 'seeds/sample_data.sql'

\echo '';
\echo '========================================';
\echo 'Setup Complete!';
\echo '========================================';
\echo '';
\echo 'Database: classera';
\echo 'Total Tables: 48';
\echo '';
\echo 'Test Login:';
\echo '- admin@classera.com / Admin@123';
\echo '- student1@example.com / Student@123';
\echo '';
