-- ============================================================================
-- Classera Database - Clean Reset (Run in pgAdmin Query Tool)
-- Copy and paste this entire file into pgAdmin Query Tool and execute
-- ============================================================================

-- WARNING: This will delete all existing data!
-- Drop and recreate the schema
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;

-- Success message
DO $$ 
BEGIN 
    RAISE NOTICE 'Schema reset complete. Now manually run each schema file in order:';
    RAISE NOTICE '1. 01_core_tables.sql';
    RAISE NOTICE '2. 02_user_tables.sql';
    RAISE NOTICE '3. 03_educational_tables.sql';
    RAISE NOTICE '4. 04_assessment_tables.sql';
    RAISE NOTICE '5. 05_accounting_tables.sql';
    RAISE NOTICE '6. 06_promotional_tables.sql';
    RAISE NOTICE '7. 07_indexes.sql';
    RAISE NOTICE '8. 08_essential_tables.sql';
    RAISE NOTICE 'Then run: rls_policies.sql and rls_policies_essential.sql';
    RAISE NOTICE 'Finally: sample_data.sql';
END $$;
