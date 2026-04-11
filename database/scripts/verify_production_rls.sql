-- ============================================================================
-- Run connected as your APPLICATION role (same as DATABASE_URL), e.g. classera_app
-- after deploy. Expect: rolbypassrls = false for current_user.
-- ============================================================================

SELECT current_user AS app_role,
       rolcanlogin,
       rolbypassrls
FROM pg_roles
WHERE rolname = current_user;

-- RLS should be enabled on tenant-heavy tables (extend list if your schema adds tables)
SELECT c.relname AS table_name,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN (
      'users',
      'courses',
      'institutes',
      'institute_managers',
      'teachers',
      'students',
      'course_enrollments',
      'course_sessions',
      'student_payments',
      'exams',
      'exam_attempts',
      'exam_questions',
      'exam_answers'
  )
ORDER BY c.relname;

-- Fail fast in manual review: any listed table missing RLS shows rls_enabled = false
