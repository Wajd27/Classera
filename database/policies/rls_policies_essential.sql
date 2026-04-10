-- ============================================================================
-- Classera Educational Platform - RLS Policies for Essential Tables
-- Description: Security policies for notifications, messages, attendance, etc.
-- ============================================================================

-- ============================================================================
-- NOTIFICATIONS POLICIES
-- ============================================================================

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
    ON notifications FOR SELECT
    USING (user_id = auth.user_id());

CREATE POLICY "Users can update their own notifications"
    ON notifications FOR UPDATE
    USING (user_id = auth.user_id());

CREATE POLICY "Super admins can view all notifications"
    ON notifications FOR SELECT
    USING (auth.is_super_admin());

CREATE POLICY "Managers can create notifications for their institute users"
    ON notifications FOR INSERT
    WITH CHECK (
        auth.is_super_admin() 
        OR (
            auth.is_institute_manager(notifications.institute_id)
            AND user_id IN (
                SELECT u.id FROM users u
                LEFT JOIN students s ON s.user_id = u.id
                LEFT JOIN teachers t ON t.user_id = u.id
                LEFT JOIN institute_managers im ON im.user_id = u.id
                WHERE s.institute_id = notifications.institute_id
                   OR t.institute_id = notifications.institute_id
                   OR im.institute_id = notifications.institute_id
            )
        )
    );

-- ============================================================================
-- MESSAGES POLICIES
-- ============================================================================

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages they sent"
    ON messages FOR SELECT
    USING (sender_id = auth.user_id() AND is_deleted_by_sender = false);

CREATE POLICY "Users can view messages they received"
    ON messages FOR SELECT
    USING (recipient_id = auth.user_id() AND is_deleted_by_recipient = false);

CREATE POLICY "Users can send messages within their institute"
    ON messages FOR INSERT
    WITH CHECK (
        sender_id = auth.user_id()
        AND institute_id = ANY(auth.user_institute_ids())
        AND (
            -- Recipient must be in same institute
            recipient_id IN (
                SELECT u.id FROM users u
                LEFT JOIN students s ON s.user_id = u.id
                LEFT JOIN teachers t ON t.user_id = u.id
                LEFT JOIN institute_managers im ON im.user_id = u.id
                WHERE s.institute_id = ANY(auth.user_institute_ids())
                   OR t.institute_id = ANY(auth.user_institute_ids())
                   OR im.institute_id = ANY(auth.user_institute_ids())
            )
        )
    );

CREATE POLICY "Users can update messages they sent or received"
    ON messages FOR UPDATE
    USING (sender_id = auth.user_id() OR recipient_id = auth.user_id());

CREATE POLICY "Super admins can view all messages"
    ON messages FOR SELECT
    USING (auth.is_super_admin());

-- ============================================================================
-- ATTENDANCE POLICIES
-- ============================================================================

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view their own attendance"
    ON attendance FOR SELECT
    USING (
        student_id IN (
            SELECT id FROM students WHERE user_id = auth.user_id()
        )
    );

CREATE POLICY "Teachers can view attendance for their courses"
    ON attendance FOR SELECT
    USING (
        course_id IN (
            SELECT id FROM courses 
            WHERE teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Teachers can manage attendance for their courses"
    ON attendance FOR ALL
    USING (
        course_id IN (
            SELECT id FROM courses 
            WHERE teacher_id IN (
                SELECT id FROM teachers WHERE user_id = auth.user_id()
            )
        )
    );

CREATE POLICY "Managers can manage attendance in their institute"
    ON attendance FOR ALL
    USING (auth.is_institute_manager(institute_id));

CREATE POLICY "Super admins can manage all attendance"
    ON attendance FOR ALL
    USING (auth.is_super_admin());

-- ============================================================================
-- USER SESSIONS POLICIES
-- ============================================================================

ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own sessions"
    ON user_sessions FOR SELECT
    USING (user_id = auth.user_id());

CREATE POLICY "Users can update their own sessions"
    ON user_sessions FOR UPDATE
    USING (user_id = auth.user_id());

CREATE POLICY "Users can revoke their own sessions"
    ON user_sessions FOR UPDATE
    USING (user_id = auth.user_id())
    WITH CHECK (user_id = auth.user_id());

CREATE POLICY "Super admins can view all sessions"
    ON user_sessions FOR SELECT
    USING (auth.is_super_admin());

CREATE POLICY "Super admins can revoke any session"
    ON user_sessions FOR UPDATE
    USING (auth.is_super_admin());

-- ============================================================================
-- EMAIL QUEUE POLICIES
-- ============================================================================

ALTER TABLE email_queue ENABLE ROW LEVEL SECURITY;

-- Only system/backend should access email queue
-- Users should not directly access this table

CREATE POLICY "Super admins can view email queue"
    ON email_queue FOR SELECT
    USING (auth.is_super_admin());

-- ============================================================================
-- FILE UPLOADS POLICIES
-- ============================================================================

ALTER TABLE file_uploads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view public files"
    ON file_uploads FOR SELECT
    USING (is_public = true AND deleted_at IS NULL);

CREATE POLICY "Users can view their own uploads"
    ON file_uploads FOR SELECT
    USING (uploaded_by = auth.user_id() AND deleted_at IS NULL);

CREATE POLICY "Users can view files from their institute"
    ON file_uploads FOR SELECT
    USING (
        institute_id = ANY(auth.user_institute_ids())
        AND access_level IN ('public', 'institute')
        AND deleted_at IS NULL
    );

CREATE POLICY "Users can upload files to their institute"
    ON file_uploads FOR INSERT
    WITH CHECK (
        uploaded_by = auth.user_id()
        AND (
            institute_id IS NULL 
            OR institute_id = ANY(auth.user_institute_ids())
        )
    );

CREATE POLICY "Users can update their own uploads"
    ON file_uploads FOR UPDATE
    USING (uploaded_by = auth.user_id());

CREATE POLICY "Managers can manage files in their institute"
    ON file_uploads FOR ALL
    USING (auth.is_institute_manager(institute_id));

CREATE POLICY "Super admins can manage all files"
    ON file_uploads FOR ALL
    USING (auth.is_super_admin());

-- ============================================================================
-- SYSTEM SETTINGS POLICIES
-- ============================================================================

ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public settings are viewable by all"
    ON system_settings FOR SELECT
    USING (is_public = true);

CREATE POLICY "Super admins can manage all settings"
    ON system_settings FOR ALL
    USING (auth.is_super_admin());

-- ============================================================================
-- SCHEDULED TASKS POLICIES
-- ============================================================================

ALTER TABLE scheduled_tasks ENABLE ROW LEVEL SECURITY;

-- Only super admins and system can access scheduled tasks

CREATE POLICY "Super admins can manage scheduled tasks"
    ON scheduled_tasks FOR ALL
    USING (auth.is_super_admin());

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON POLICY "Users can view their own notifications" ON notifications IS 
    'Users can only see notifications sent to them';
COMMENT ON POLICY "Students can view their own attendance" ON attendance IS 
    'Students can view their attendance records';
COMMENT ON POLICY "Teachers can manage attendance for their courses" ON attendance IS 
    'Teachers can mark and manage attendance for courses they teach';
