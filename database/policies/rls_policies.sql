-- ============================================================================
-- Classera Educational Platform - Row Level Security (RLS) Policies
-- Description: Comprehensive RLS policies for multi-tenant data isolation
-- ============================================================================

-- ============================================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================================

-- Core tables
ALTER TABLE institutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE institute_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- User tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE institute_managers ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_registration_forms ENABLE ROW LEVEL SECURITY;

-- Educational tables
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE material_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_submissions ENABLE ROW LEVEL SECURITY;

-- Assessment tables
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- Accounting tables
ALTER TABLE expense_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_salaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

-- Promotional tables
ALTER TABLE resource_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotional_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotional_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- CREATE AUTH SCHEMA
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS auth;

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Get current user's ID from JWT or session
CREATE OR REPLACE FUNCTION auth.user_id() RETURNS UUID AS $$
    SELECT COALESCE(
        current_setting('app.current_user_id', TRUE)::UUID,
        NULL
    );
$$ LANGUAGE SQL STABLE;

-- Get current user's type
CREATE OR REPLACE FUNCTION auth.user_type() RETURNS user_type_enum AS $$
    SELECT user_type FROM users WHERE id = auth.user_id();
$$ LANGUAGE SQL STABLE;

-- Check if current user is super admin
CREATE OR REPLACE FUNCTION auth.is_super_admin() RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM super_admins 
        WHERE id = auth.user_id() AND is_active = true
    );
$$ LANGUAGE SQL STABLE;

-- Get institute IDs that current user has access to
CREATE OR REPLACE FUNCTION auth.user_institute_ids() RETURNS UUID[] AS $$
DECLARE
    u_type user_type_enum;
    institute_ids UUID[];
BEGIN
    u_type := auth.user_type();
    
    IF auth.is_super_admin() THEN
        -- Super admins can access all institutes
        SELECT ARRAY_AGG(id) INTO institute_ids FROM institutes;
    ELSIF u_type = 'super_admin' THEN
        -- users.user_type = super_admin but no row in super_admins (app login)
        SELECT ARRAY_AGG(id) INTO institute_ids FROM institutes WHERE is_active = true;
    ELSIF u_type = 'institute_manager' THEN
        -- Managers can access their institutes
        SELECT ARRAY_AGG(institute_id) INTO institute_ids 
        FROM institute_managers 
        WHERE user_id = auth.user_id() AND is_active = true;
    ELSIF u_type = 'teacher' THEN
        -- Teachers can access their institute
        SELECT ARRAY_AGG(institute_id) INTO institute_ids 
        FROM teachers 
        WHERE user_id = auth.user_id() AND is_active = true;
    ELSIF u_type = 'student' THEN
        -- Students can access their institute
        SELECT ARRAY_AGG(institute_id) INTO institute_ids 
        FROM students 
        WHERE user_id = auth.user_id() AND is_active = true;
    END IF;
    
    RETURN COALESCE(institute_ids, ARRAY[]::UUID[]);
END;
$$ LANGUAGE plpgsql STABLE;

-- Check if user is manager of specific institute
CREATE OR REPLACE FUNCTION auth.is_institute_manager(inst_id UUID) RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM institute_managers 
        WHERE user_id = auth.user_id() 
        AND institute_id = inst_id 
        AND is_active = true
    );
$$ LANGUAGE SQL STABLE;

-- Check if user is teacher at specific institute
CREATE OR REPLACE FUNCTION auth.is_teacher(inst_id UUID) RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM teachers 
        WHERE user_id = auth.user_id() 
        AND institute_id = inst_id 
        AND is_active = true
    );
$$ LANGUAGE SQL STABLE;

-- Check if user is student at specific institute
CREATE OR REPLACE FUNCTION auth.is_student(inst_id UUID) RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM students 
        WHERE user_id = auth.user_id() 
        AND institute_id = inst_id 
        AND is_active = true
    );
$$ LANGUAGE SQL STABLE;

-- ============================================================================
-- SUPER ADMIN POLICIES (No RLS on super_admins table)
-- ============================================================================

-- Super admins table is not restricted - they have full access
-- This is intentional as super admins manage the platform

-- ============================================================================
-- INSTITUTES POLICIES
-- ============================================================================

CREATE POLICY "Super admins can view all institutes"
    ON institutes FOR SELECT
    USING (auth.is_super_admin());

CREATE POLICY "Super admins can create institutes"
    ON institutes FOR INSERT
    WITH CHECK (auth.is_super_admin());

CREATE POLICY "Super admins can update all institutes"
    ON institutes FOR UPDATE
    USING (auth.is_super_admin());

CREATE POLICY "Super admins can delete institutes"
    ON institutes FOR DELETE
    USING (auth.is_super_admin());

CREATE POLICY "Managers can view their institutes"
    ON institutes FOR SELECT
    USING (id = ANY(auth.user_institute_ids()));

CREATE POLICY "Managers can update their institutes"
    ON institutes FOR UPDATE
    USING (auth.is_institute_manager(id));

-- ============================================================================
-- USERS POLICIES
-- ============================================================================

CREATE POLICY "Users can view their own data"
    ON users FOR SELECT
    USING (id = auth.user_id());

CREATE POLICY "Super admins can view all users"
    ON users FOR SELECT
    USING (auth.is_super_admin());

CREATE POLICY "Managers can view users in their institutes"
    ON users FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM institute_managers im
            WHERE im.user_id = users.id 
            AND im.institute_id = ANY(auth.user_institute_ids())
        )
        OR EXISTS (
            SELECT 1 FROM teachers t
            WHERE t.user_id = users.id 
            AND t.institute_id = ANY(auth.user_institute_ids())
        )
        OR EXISTS (
            SELECT 1 FROM students s
            WHERE s.user_id = users.id 
            AND s.institute_id = ANY(auth.user_institute_ids())
        )
    );

CREATE POLICY "Users can update their own data"
    ON users FOR UPDATE
    USING (id = auth.user_id());

-- ============================================================================
-- INSTITUTE MANAGERS POLICIES
-- ============================================================================

CREATE POLICY "Managers can view managers in their institutes"
    ON institute_managers FOR SELECT
    USING (institute_id = ANY(auth.user_institute_ids()));

CREATE POLICY "Super admins can manage all managers"
    ON institute_managers FOR ALL
    USING (auth.is_super_admin());

-- ============================================================================
-- TEACHERS POLICIES
-- ============================================================================

CREATE POLICY "Teachers can view themselves"
    ON teachers FOR SELECT
    USING (user_id = auth.user_id());

CREATE POLICY "Managers can view teachers in their institutes"
    ON teachers FOR SELECT
    USING (institute_id = ANY(auth.user_institute_ids()));

CREATE POLICY "Managers can manage teachers in their institutes"
    ON teachers FOR ALL
    USING (auth.is_institute_manager(institute_id));

-- ============================================================================
-- STUDENTS POLICIES
-- ============================================================================

CREATE POLICY "Students can view themselves"
    ON students FOR SELECT
    USING (user_id = auth.user_id());

CREATE POLICY "Teachers can view students in their institute"
    ON students FOR SELECT
    USING (institute_id = ANY(auth.user_institute_ids()));

CREATE POLICY "Managers can manage students in their institutes"
    ON students FOR ALL
    USING (auth.is_institute_manager(institute_id));

-- ============================================================================
-- COURSES POLICIES
-- ============================================================================

CREATE POLICY "Public courses are viewable by anyone"
    ON courses FOR SELECT
    USING (status = 'published' AND is_visible = true);

CREATE POLICY "Teachers can view courses in their institute"
    ON courses FOR SELECT
    USING (institute_id = ANY(auth.user_institute_ids()));

CREATE POLICY "Managers can manage courses in their institutes"
    ON courses FOR ALL
    USING (auth.is_institute_manager(institute_id));

CREATE POLICY "Teachers can update their own courses"
    ON courses FOR UPDATE
    USING (teacher_id IN (
        SELECT id FROM teachers WHERE user_id = auth.user_id()
    ));

-- ============================================================================
-- COURSE ENROLLMENTS POLICIES
-- ============================================================================

CREATE POLICY "Students can view their own enrollments"
    ON course_enrollments FOR SELECT
    USING (student_id IN (
        SELECT id FROM students WHERE user_id = auth.user_id()
    ));

CREATE POLICY "Teachers can view enrollments in their courses"
    ON course_enrollments FOR SELECT
    USING (
        course_id IN (
            SELECT id FROM courses 
            WHERE teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Managers can manage enrollments in their institutes"
    ON course_enrollments FOR ALL
    USING (
        course_id IN (
            SELECT id FROM courses 
            WHERE institute_id = ANY(auth.user_institute_ids())
        )
    );

CREATE POLICY "Teachers can manage enrollments for courses they teach"
    ON course_enrollments FOR ALL
    USING (
        course_id IN (
            SELECT id FROM courses
            WHERE teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
    );

-- ============================================================================
-- COURSE MATERIALS
-- ============================================================================

CREATE POLICY "Students can view active materials for enrolled courses"
    ON course_materials FOR SELECT
    USING (
        is_active = true
        AND course_id IN (
            SELECT ce.course_id FROM course_enrollments ce
            WHERE ce.student_id IN (
                SELECT id FROM students WHERE user_id = auth.user_id()
            )
            AND ce.enrollment_status NOT IN ('dropped', 'failed', 'suspended')
        )
    );

CREATE POLICY "Teachers can manage materials for their courses"
    ON course_materials FOR ALL
    USING (
        course_id IN (
            SELECT id FROM courses
            WHERE teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Managers can manage materials in their institutes"
    ON course_materials FOR ALL
    USING (
        course_id IN (
            SELECT id FROM courses
            WHERE institute_id = ANY(auth.user_institute_ids())
        )
    );

-- ============================================================================
-- EXAMS POLICIES
-- ============================================================================

CREATE POLICY "Students can view published exams for their courses"
    ON exams FOR SELECT
    USING (
        status = 'published' 
        AND course_id IN (
            SELECT course_id FROM course_enrollments 
            WHERE student_id IN (
                SELECT id FROM students WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Teachers can manage exams for their courses"
    ON exams FOR ALL
    USING (
        course_id IN (
            SELECT id FROM courses 
            WHERE teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Managers can manage exams in their institutes"
    ON exams FOR ALL
    USING (institute_id = ANY(auth.user_institute_ids()));

-- ============================================================================
-- EXAM ATTEMPTS POLICIES
-- ============================================================================

CREATE POLICY "Students can view their own attempts"
    ON exam_attempts FOR SELECT
    USING (student_id IN (
        SELECT id FROM students WHERE user_id = auth.user_id()
    ));

CREATE POLICY "Students can create their own attempts"
    ON exam_attempts FOR INSERT
    WITH CHECK (student_id IN (
        SELECT id FROM students WHERE user_id = auth.user_id()
    ));

CREATE POLICY "Teachers can view attempts for their exams"
    ON exam_attempts FOR SELECT
    USING (
        exam_id IN (
            SELECT id FROM exams 
            WHERE course_id IN (
                SELECT id FROM courses 
                WHERE teacher_id IN (
                    SELECT id FROM teachers WHERE user_id = auth.user_id()
                )
            )
        )
    );

CREATE POLICY "Managers can view attempts in their institutes"
    ON exam_attempts FOR SELECT
    USING (
        exam_id IN (
            SELECT id FROM exams
            WHERE institute_id = ANY(auth.user_institute_ids())
        )
    );

CREATE POLICY "Students can update their own in-progress attempts"
    ON exam_attempts FOR UPDATE
    USING (
        student_id IN (
            SELECT id FROM students WHERE user_id = auth.user_id()
        )
        AND status = 'in_progress'
    )
    WITH CHECK (
        student_id IN (
            SELECT id FROM students WHERE user_id = auth.user_id()
        )
    );

CREATE POLICY "Teachers can update attempts for their exams"
    ON exam_attempts FOR UPDATE
    USING (
        exam_id IN (
            SELECT id FROM exams
            WHERE course_id IN (
                SELECT id FROM courses
                WHERE teacher_id IN (
                    SELECT id FROM teachers WHERE user_id = auth.user_id()
                )
            )
        )
    );

CREATE POLICY "Managers can update attempts in their institutes"
    ON exam_attempts FOR UPDATE
    USING (
        exam_id IN (
            SELECT id FROM exams
            WHERE institute_id = ANY(auth.user_institute_ids())
        )
    );

-- EXAM QUESTIONS (RLS was enabled without policies)
CREATE POLICY "Students can view questions for published exams in their courses"
    ON exam_questions FOR SELECT
    USING (
        exam_id IN (
            SELECT e.id FROM exams e
            WHERE e.status = 'published'
            AND e.course_id IN (
                SELECT course_id FROM course_enrollments
                WHERE student_id IN (
                    SELECT id FROM students WHERE user_id = auth.user_id()
                )
            )
        )
    );

CREATE POLICY "Teachers can manage questions for their exams"
    ON exam_questions FOR ALL
    USING (
        exam_id IN (
            SELECT id FROM exams
            WHERE course_id IN (
                SELECT id FROM courses
                WHERE teacher_id IN (
                    SELECT id FROM teachers WHERE user_id = auth.user_id()
                )
            )
        )
    );

CREATE POLICY "Managers can manage questions in their institutes"
    ON exam_questions FOR ALL
    USING (
        exam_id IN (
            SELECT id FROM exams
            WHERE institute_id = ANY(auth.user_institute_ids())
        )
    );

-- EXAM ANSWERS
CREATE POLICY "Students can view answers for their attempts"
    ON exam_answers FOR SELECT
    USING (
        attempt_id IN (
            SELECT id FROM exam_attempts
            WHERE student_id IN (
                SELECT id FROM students WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Students can insert answers for in-progress attempts"
    ON exam_answers FOR INSERT
    WITH CHECK (
        attempt_id IN (
            SELECT id FROM exam_attempts
            WHERE student_id IN (
                SELECT id FROM students WHERE user_id = auth.user_id()
            )
            AND status = 'in_progress'
        )
    );

CREATE POLICY "Students can update answers for in-progress attempts"
    ON exam_answers FOR UPDATE
    USING (
        attempt_id IN (
            SELECT id FROM exam_attempts
            WHERE student_id IN (
                SELECT id FROM students WHERE user_id = auth.user_id()
            )
            AND status = 'in_progress'
        )
    );

CREATE POLICY "Teachers can view answers for their exams"
    ON exam_answers FOR SELECT
    USING (
        attempt_id IN (
            SELECT ea.id FROM exam_attempts ea
            JOIN exams e ON e.id = ea.exam_id
            JOIN courses c ON c.id = e.course_id
            WHERE c.teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Managers can view answers in their institutes"
    ON exam_answers FOR SELECT
    USING (
        attempt_id IN (
            SELECT ea.id FROM exam_attempts ea
            JOIN exams e ON e.id = ea.exam_id
            WHERE e.institute_id = ANY(auth.user_institute_ids())
        )
    );

-- ============================================================================
-- ACCOUNTING POLICIES
-- ============================================================================

CREATE POLICY "Managers can manage accounting in their institutes"
    ON accounting_transactions FOR ALL
    USING (auth.is_institute_manager(institute_id));

CREATE POLICY "Managers can manage salaries in their institutes"
    ON teacher_salaries FOR ALL
    USING (auth.is_institute_manager(institute_id));

CREATE POLICY "Teachers can view their own salaries"
    ON teacher_salaries FOR SELECT
    USING (teacher_id IN (
        SELECT id FROM teachers WHERE user_id = auth.user_id()
    ));

CREATE POLICY "Students can view their own payments"
    ON student_payments FOR SELECT
    USING (student_id IN (
        SELECT id FROM students WHERE user_id = auth.user_id()
    ));

CREATE POLICY "Managers can manage payments in their institutes"
    ON student_payments FOR ALL
    USING (auth.is_institute_manager(institute_id));

-- ============================================================================
-- PROMOTIONAL PAGES POLICIES
-- ============================================================================

CREATE POLICY "Public promotional pages are viewable by anyone"
    ON promotional_pages FOR SELECT
    USING (is_published = true);

CREATE POLICY "Managers can manage promotional pages for their institutes"
    ON promotional_pages FOR ALL
    USING (auth.is_institute_manager(institute_id));

-- ============================================================================
-- RESOURCE LIBRARY POLICIES
-- ============================================================================

CREATE POLICY "Public resources are viewable by anyone"
    ON resource_library FOR SELECT
    USING (access_level = 'public');

CREATE POLICY "Institute members can view member resources"
    ON resource_library FOR SELECT
    USING (
        access_level IN ('public', 'institute_members')
        AND institute_id = ANY(auth.user_institute_ids())
    );

CREATE POLICY "Teachers can view teacher resources"
    ON resource_library FOR SELECT
    USING (
        (access_level = 'teachers_only' AND auth.is_teacher(institute_id))
        OR (access_level IN ('public', 'institute_members') AND institute_id = ANY(auth.user_institute_ids()))
    );

CREATE POLICY "Managers can manage resources in their institutes"
    ON resource_library FOR ALL
    USING (auth.is_institute_manager(institute_id));

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON POLICY "Super admins can view all institutes" ON institutes IS 
    'Super admins have full access to view all institutes';
COMMENT ON POLICY "Students can view their own enrollments" ON course_enrollments IS 
    'Students can only see their own course enrollments';
COMMENT ON POLICY "Teachers can manage exams for their courses" ON exams IS 
    'Teachers have full control over exams in courses they teach';
