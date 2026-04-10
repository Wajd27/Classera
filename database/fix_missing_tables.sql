-- ============================================================================
-- Quick Fix: Run Missing Schema Files
-- Run this in pgAdmin Query Tool
-- ============================================================================

\echo 'Running missing schema files...'

-- Core tables
\i 'C:/Users/Wajd/Desktop/Ai/Classera/database/schema/01_core_tables.sql'

-- User tables
\i 'C:/Users/Wajd/Desktop/Ai/Classera/database/schema/02_user_tables.sql'

-- Educational tables
\i 'C:/Users/Wajd/Desktop/Ai/Classera/database/schema/03_educational_tables.sql'

-- Assessment tables
\i 'C:/Users/Wajd/Desktop/Ai/Classera/database/schema/04_assessment_tables.sql'

-- Accounting tables
\i 'C:/Users/Wajd/Desktop/Ai/Classera/database/schema/05_accounting_tables.sql'

\echo 'Schema files completed!'
\echo 'Now run the seed data...'

-- Seed data
\i 'C:/Users/Wajd/Desktop/Ai/Classera/database/seeds/sample_data.sql'

\echo 'All done! Run test again.'
