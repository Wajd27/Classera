-- ============================================================================
-- Classera Educational Platform - RLS Policies for Session Management
-- Description: Security policies for session-related tables
-- ============================================================================

-- ============================================================================
-- COURSE SESSIONS POLICIES
-- ============================================================================

ALTER TABLE course_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published session schedules"
    ON course_sessions FOR SELECT
    USING (
        status = 'scheduled' 
        AND course_id IN (
            SELECT id FROM courses WHERE status = 'published' AND is_visible = true
        )
    );

CREATE POLICY "Students can view sessions for their enrolled courses"
    ON course_sessions FOR SELECT
    USING (
        course_id IN (
            SELECT course_id FROM course_enrollments
            WHERE student_id IN (
                SELECT id FROM students WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Teachers can view sessions for their courses"
    ON course_sessions FOR SELECT
    USING (
        course_id IN (
            SELECT id FROM courses 
            WHERE teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
        OR instructor_id IN (
            SELECT id FROM teachers WHERE user_id = auth.user_id()
        )
    );

CREATE POLICY "Teachers can manage sessions for their courses"
    ON course_sessions FOR ALL
    USING (
        course_id IN (
            SELECT id FROM courses 
            WHERE teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Managers can manage sessions in their institute"
    ON course_sessions FOR ALL
    USING (auth.is_institute_manager(institute_id));

CREATE POLICY "Super admins can manage all sessions"
    ON course_sessions FOR ALL
    USING (auth.is_super_admin());

-- ============================================================================
-- SESSION REQUIREMENTS POLICIES
-- ============================================================================

ALTER TABLE session_requirements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view requirements for their enrolled courses"
    ON session_requirements FOR SELECT
    USING (
        course_id IN (
            SELECT course_id FROM course_enrollments
            WHERE student_id IN (
                SELECT id FROM students WHERE user_id = auth.user_id()
            )
        )
        OR session_id IN (
            SELECT id FROM course_sessions
            WHERE course_id IN (
                SELECT course_id FROM course_enrollments
                WHERE student_id IN (
                    SELECT id FROM students WHERE user_id = auth.user_id()
                )
            )
        )
    );

CREATE POLICY "Teachers can manage requirements for their courses"
    ON session_requirements FOR ALL
    USING (
        course_id IN (
            SELECT id FROM courses 
            WHERE teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
        OR session_id IN (
            SELECT id FROM course_sessions
            WHERE course_id IN (
                SELECT id FROM courses 
                WHERE teacher_id IN (
                    SELECT id FROM teachers WHERE user_id = auth.user_id()
                )
            )
        )
    );

CREATE POLICY "Managers can manage requirements in their institute"
    ON session_requirements FOR ALL
    USING (
        course_id IN (
            SELECT id FROM courses WHERE institute_id = ANY(auth.user_institute_ids())
        )
    );

CREATE POLICY "Super admins can manage all requirements"
    ON session_requirements FOR ALL
    USING (auth.is_super_admin());

-- ============================================================================
-- STUDENT SESSION PREPARATIONS POLICIES
-- ============================================================================

ALTER TABLE student_session_preparations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view their own preparations"
    ON student_session_preparations FOR SELECT
    USING (
        student_id IN (
            SELECT id FROM students WHERE user_id = auth.user_id()
        )
    );

CREATE POLICY "Students can update their own preparations"
    ON student_session_preparations FOR ALL
    USING (
        student_id IN (
            SELECT id FROM students WHERE user_id = auth.user_id()
        )
    );

CREATE POLICY "Teachers can view preparations for their courses"
    ON student_session_preparations FOR SELECT
    USING (
        session_id IN (
            SELECT id FROM course_sessions
            WHERE course_id IN (
                SELECT id FROM courses 
                WHERE teacher_id IN (
                    SELECT id FROM teachers WHERE user_id = auth.user_id()
                )
            )
        )
    );

CREATE POLICY "Teachers can verify preparations for their courses"
    ON student_session_preparations FOR UPDATE
    USING (
        session_id IN (
            SELECT id FROM course_sessions
            WHERE course_id IN (
                SELECT id FROM courses 
                WHERE teacher_id IN (
                    SELECT id FROM teachers WHERE user_id = auth.user_id()
                )
            )
        )
    );

CREATE POLICY "Managers can manage preparations in their institute"
    ON student_session_preparations FOR ALL
    USING (
        student_id IN (
            SELECT id FROM students WHERE institute_id = ANY(auth.user_institute_ids())
        )
    );

CREATE POLICY "Super admins can manage all preparations"
    ON student_session_preparations FOR ALL
    USING (auth.is_super_admin());

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON POLICY "Students can view sessions for their enrolled courses" ON course_sessions IS 
    'Students can view session schedules for courses they are enrolled in';
COMMENT ON POLICY "Teachers can manage sessions for their courses" ON course_sessions IS 
    'Teachers can create and manage sessions for courses they teach';
COMMENT ON POLICY "Students can update their own preparations" ON student_session_preparations IS 
    'Students can mark requirements as completed and submit verification';
