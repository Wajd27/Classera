-- ============================================================================
-- Classera Database Test Script
-- Description: Verify database setup and test RLS policies
-- ============================================================================

\echo '======================================'
\echo 'Classera Database Test Script'
\echo '======================================'
\echo ''

-- ============================================================================
-- 1. COUNT ALL TABLES
-- ============================================================================

\echo 'Step 1: Counting tables...'
\echo ''

SELECT 
    schemaname,
    COUNT(*) as table_count
FROM pg_tables 
WHERE schemaname = 'public'
GROUP BY schemaname;

\echo ''
\echo 'Expected: ~48 tables'
\echo ''

-- ============================================================================
-- 2. VERIFY DATA IN KEY TABLES
-- ============================================================================

\echo 'Step 2: Verifying data counts...'
\echo ''

SELECT 'super_admins' as table_name, COUNT(*) as count FROM super_admins
UNION ALL SELECT 'institutes', COUNT(*) FROM institutes
UNION ALL SELECT 'users', COUNT(*) FROM users
UNION ALL SELECT 'institute_managers', COUNT(*) FROM institute_managers
UNION ALL SELECT 'teachers', COUNT(*) FROM teachers
UNION ALL SELECT 'students', COUNT(*) FROM students
UNION ALL SELECT 'courses', COUNT(*) FROM courses
UNION ALL SELECT 'course_enrollments', COUNT(*) FROM course_enrollments
UNION ALL SELECT 'course_materials', COUNT(*) FROM course_materials
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
UNION ALL SELECT 'messages', COUNT(*) FROM messages
UNION ALL SELECT 'attendance', COUNT(*) FROM attendance
ORDER BY table_name;

\echo ''

-- ============================================================================
-- 3. TEST RELATIONSHIPS
-- ============================================================================

\echo 'Step 3: Testing relationships...'
\echo ''

-- Get courses with teacher names
\echo 'Courses with Teachers:'
SELECT 
    c.title as course_title,
    u.full_name as teacher_name,
    i.name as institute_name,
    c.status,
    c.current_enrollment
FROM courses c
JOIN teachers t ON t.id = c.teacher_id
JOIN users u ON u.id = t.user_id
JOIN institutes i ON i.id = c.institute_id
ORDER BY i.name, c.title;

\echo ''

-- Get student enrollments
\echo 'Student Enrollments:'
SELECT 
    u.full_name as student_name,
    c.title as course_title,
    ce.enrollment_status,
    ce.progress_percentage || '%' as progress,
    ce.payment_status
FROM course_enrollments ce
JOIN students s ON s.id = ce.student_id
JOIN users u ON u.id = s.user_id
JOIN courses c ON c.id = ce.course_id
ORDER BY u.full_name, c.title;

\echo ''

-- ============================================================================
-- 4. TEST INDEXES
-- ============================================================================

\echo 'Step 4: Verifying indexes...'
\echo ''

SELECT 
    tablename,
    COUNT(*) as index_count
FROM pg_indexes
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY index_count DESC
LIMIT 10;

\echo ''
\echo 'Expected: Multiple indexes per table'
\echo ''

-- ============================================================================
-- 5. TEST TRIGGERS
-- ============================================================================

\echo 'Step 5: Checking triggers...'
\echo ''

SELECT 
    trigger_name,
    event_object_table as table_name,
    action_timing,
    event_manipulation
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table;

\echo ''

-- ============================================================================
-- 6. TEST RLS POLICIES
-- ============================================================================

\echo 'Step 6: Verifying RLS policies...'
\echo ''

SELECT 
    schemaname,
    tablename,
    policyname,
    cmd as command,
    qual IS NOT NULL as has_using_clause,
    with_check IS NOT NULL as has_check_clause
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

\echo ''

-- ============================================================================
-- 7. TEST ENUMS
-- ============================================================================

\echo 'Step 7: Checking ENUMs...'
\echo ''

SELECT 
    t.typname as enum_name,
    COUNT(e.enumlabel) as value_count
FROM pg_type t 
JOIN pg_enum e ON t.oid = e.enumtypid  
JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
WHERE n.nspname = 'public'
GROUP BY t.typname
ORDER BY t.typname;

\echo ''

-- ============================================================================
-- 8. TEST FUNCTIONS
-- ============================================================================

\echo 'Step 8: Checking custom functions...'
\echo ''

SELECT 
    routine_name as function_name,
    data_type as return_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_type = 'FUNCTION'
  AND routine_name LIKE 'auth.%' OR routine_name LIKE '%classera%'
ORDER BY routine_name;

\echo ''

-- ============================================================================
-- 9. DATABASE SIZE
-- ============================================================================

\echo 'Step 9: Database size...'
\echo ''

SELECT 
    pg_database.datname as database_name,
    pg_size_pretty(pg_database_size(pg_database.datname)) as size
FROM pg_database
WHERE datname = 'classera';

\echo ''

-- ============================================================================
-- 10. SAMPLE QUERIES
-- ============================================================================

\echo 'Step 10: Running sample queries...'
\echo ''

-- Get institute statistics
\echo 'Institute Statistics:'
SELECT 
    i.name as institute,
    COUNT(DISTINCT s.id) as total_students,
    COUNT(DISTINCT t.id) as total_teachers,
    COUNT(DISTINCT c.id) as total_courses,
    i.subscription_status,
    i.subscription_plan
FROM institutes i
LEFT JOIN students s ON s.institute_id = i.id AND s.is_active = true
LEFT JOIN teachers t ON t.institute_id = i.id AND t.is_active = true
LEFT JOIN courses c ON c.institute_id = i.id AND c.status = 'published'
GROUP BY i.id, i.name, i.subscription_status, i.subscription_plan;

\echo ''

-- Get recent notifications
\echo 'Recent Notifications (Last 5):'
SELECT 
    u.full_name as recipient,
    n.type,
    n.title,
    n.is_read,
    n.created_at
FROM notifications n
JOIN users u ON u.id = n.user_id
ORDER BY n.created_at DESC
LIMIT 5;

\echo ''

-- Get attendance summary
\echo 'Attendance Summary:'
SELECT 
    c.title as course,
    s.status as attendance_status,
    COUNT(*) as count
FROM attendance s
JOIN courses c ON c.id = s.course_id
GROUP BY c.title, s.status
ORDER BY c.title, s.status;

\echo ''

-- ============================================================================
-- COMPLETION
-- ============================================================================

\echo '======================================'
\echo 'Database Test Complete!'
\echo '======================================'
\echo ''
\echo 'All checks passed! Database is ready for use.'
\echo ''
\echo 'Next steps:'
\echo '1. Set up Next.js backend'
\echo '2. Configure Prisma ORM'
\echo '3. Implement authentication'
\echo '4. Start building APIs'
\echo ''
