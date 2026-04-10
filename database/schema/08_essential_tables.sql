-- ============================================================================
-- Classera Educational Platform - Essential Additional Tables
-- Description: Critical tables for notifications, messaging, attendance, sessions, and utilities
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE notification_type_enum AS ENUM (
    'grade_posted',
    'exam_reminder',
    'exam_graded',
    'assignment_due',
    'assignment_graded',
    'payment_due',
    'payment_received',
    'course_enrollment',
    'certificate_issued',
    'announcement',
    'message_received',
    'attendance_marked',
    'system_alert'
);

CREATE TYPE attendance_status_enum AS ENUM (
    'present',
    'absent',
    'late',
    'excused',
    'half_day'
);

CREATE TYPE message_status_enum AS ENUM (
    'sent',
    'delivered',
    'read',
    'archived',
    'deleted'
);

CREATE TYPE email_status_enum AS ENUM (
    'pending',
    'sending',
    'sent',
    'failed',
    'bounced'
);

-- ============================================================================
-- NOTIFICATIONS TABLE
-- ============================================================================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Recipient
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    institute_id UUID REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Notification Details
    type notification_type_enum NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    
    -- Action
    action_url TEXT, -- URL to navigate when clicked
    action_text VARCHAR(100), -- Button text like "View Grade", "Take Exam"
    
    -- Related Entity
    entity_type VARCHAR(50), -- 'course', 'exam', 'assignment', 'payment'
    entity_id UUID,
    
    -- Status
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    is_archived BOOLEAN DEFAULT false,
    
    -- Priority
    priority INTEGER DEFAULT 0, -- Higher number = higher priority
    
    -- Expiry
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_entity ON notifications(entity_type, entity_id);
CREATE INDEX idx_notifications_priority ON notifications(user_id, priority DESC, created_at DESC);

-- ============================================================================
-- MESSAGES TABLE (Chat/Messaging)
-- ============================================================================

CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Sender & Recipient
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Context
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    parent_message_id UUID REFERENCES messages(id), -- For threading/replies
    
    -- Message Content
    subject VARCHAR(255),
    content TEXT NOT NULL,
    
    -- Attachments
    attachment_urls TEXT[],
    
    -- Status
    status message_status_enum DEFAULT 'sent',
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    
    -- Flags
    is_starred BOOLEAN DEFAULT false,
    is_archived BOOLEAN DEFAULT false,
    is_deleted_by_sender BOOLEAN DEFAULT false,
    is_deleted_by_recipient BOOLEAN DEFAULT false,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_messages_sender ON messages(sender_id, created_at DESC);
CREATE INDEX idx_messages_recipient ON messages(recipient_id, created_at DESC);
CREATE INDEX idx_messages_unread ON messages(recipient_id, is_read) WHERE is_read = false;
CREATE INDEX idx_messages_course ON messages(course_id);
CREATE INDEX idx_messages_thread ON messages(parent_message_id);
CREATE INDEX idx_messages_institute ON messages(institute_id);

-- ============================================================================
-- ATTENDANCE TABLE
-- ============================================================================

CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Course & Student
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Date & Session
    attendance_date DATE NOT NULL,
    session_number INTEGER, -- For multiple sessions per day
    session_name VARCHAR(100), -- e.g., "Morning Session", "Lab 3"
    
    -- Status
    status attendance_status_enum NOT NULL DEFAULT 'present',
    
    -- Time
    check_in_time TIME,
    check_out_time TIME,
    
    -- Notes
    notes TEXT,
    excuse_reason TEXT,
    excuse_document_url TEXT,
    
    -- Approval (for excused absences)
    is_approved BOOLEAN,
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    marked_by UUID NOT NULL REFERENCES users(id), -- Teacher who marked attendance
    
    -- Unique constraint: one attendance record per student per course per date per session
    UNIQUE(course_id, student_id, attendance_date, session_number)
);

-- Indexes
CREATE INDEX idx_attendance_course ON attendance(course_id, attendance_date DESC);
CREATE INDEX idx_attendance_student ON attendance(student_id, attendance_date DESC);
CREATE INDEX idx_attendance_date ON attendance(attendance_date);
CREATE INDEX idx_attendance_status ON attendance(status);
CREATE INDEX idx_attendance_institute ON attendance(institute_id);

-- ============================================================================
-- USER SESSIONS TABLE
-- ============================================================================

CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- User
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Session Token
    token_hash VARCHAR(255) NOT NULL UNIQUE, -- Hashed JWT or session token
    refresh_token_hash VARCHAR(255), -- For refresh token rotation
    
    -- Device & Location
    ip_address INET,
    user_agent TEXT,
    device_type VARCHAR(50), -- 'desktop', 'mobile', 'tablet'
    device_name VARCHAR(100),
    browser_name VARCHAR(50),
    os_name VARCHAR(50),
    
    -- Location (optional, from IP)
    country VARCHAR(100),
    city VARCHAR(100),
    
    -- Session Details
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    revoked BOOLEAN DEFAULT false,
    revoked_at TIMESTAMP WITH TIME ZONE,
    revoked_reason VARCHAR(255),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_sessions_user ON user_sessions(user_id, last_activity DESC);
CREATE INDEX idx_sessions_token ON user_sessions(token_hash);
CREATE INDEX idx_sessions_active ON user_sessions(user_id, is_active) WHERE is_active = true;
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at) WHERE is_active = true;

-- ============================================================================
-- EMAIL QUEUE TABLE
-- ============================================================================

CREATE TABLE email_queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Recipient
    recipient_email VARCHAR(255) NOT NULL,
    recipient_name VARCHAR(255),
    recipient_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    
    -- Email Content
    subject VARCHAR(255) NOT NULL,
    body_html TEXT, -- HTML version
    body_text TEXT, -- Plain text version
    
    -- Template
    template_name VARCHAR(100), -- e.g., 'welcome_email', 'password_reset'
    template_data JSONB DEFAULT '{}', -- Data to populate template
    
    -- Attachments
    attachment_urls TEXT[],
    
    -- Sender
    from_email VARCHAR(255),
    from_name VARCHAR(255),
    reply_to_email VARCHAR(255),
    
    -- Status
    status email_status_enum DEFAULT 'pending',
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    
    -- Scheduling
    scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP WITH TIME ZONE,
    
    -- Error Handling
    error_message TEXT,
    last_attempt_at TIMESTAMP WITH TIME ZONE,
    
    -- External Service
    email_service_provider VARCHAR(50), -- 'sendgrid', 'ses', 'mailgun'
    external_message_id VARCHAR(255), -- ID from email service
    
    -- Priority
    priority INTEGER DEFAULT 5, -- 1-10, higher = more important
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_email_queue_status ON email_queue(status, scheduled_for);
CREATE INDEX idx_email_queue_recipient ON email_queue(recipient_email);
CREATE INDEX idx_email_queue_pending ON email_queue(priority DESC, scheduled_for) 
    WHERE status = 'pending';
CREATE INDEX idx_email_queue_user ON email_queue(recipient_user_id);

-- ============================================================================
-- FILE UPLOADS TABLE
-- ============================================================================

CREATE TABLE file_uploads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Owner
    institute_id UUID REFERENCES institutes(id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    
    -- File Information
    file_name VARCHAR(255) NOT NULL,
    original_file_name VARCHAR(255),
    file_size_bytes BIGINT NOT NULL,
    mime_type VARCHAR(100),
    file_extension VARCHAR(10),
    
    -- Storage
    file_url TEXT NOT NULL, -- Public URL
    storage_path TEXT, -- Internal storage path
    storage_provider VARCHAR(50), -- 'local', 'vercel_blob', 'supabase', 's3'
    bucket_name VARCHAR(100),
    
    -- Related Entity
    entity_type VARCHAR(50), -- 'course_material', 'assignment_submission', 'profile_avatar', etc.
    entity_id UUID,
    
    -- Metadata
    width INTEGER, -- For images
    height INTEGER, -- For images
    duration_seconds INTEGER, -- For videos/audio
    
    -- Access Control
    is_public BOOLEAN DEFAULT false,
    access_level VARCHAR(50), -- 'public', 'institute', 'course', 'private'
    
    -- Usage Tracking
    download_count INTEGER DEFAULT 0,
    last_accessed_at TIMESTAMP WITH TIME ZONE,
    
    -- File Processing
    is_processed BOOLEAN DEFAULT false,
    processing_status VARCHAR(50), -- 'pending', 'processing', 'completed', 'failed'
    processing_error TEXT,
    
    -- Virus Scan
    is_scanned BOOLEAN DEFAULT false,
    scan_result VARCHAR(50), -- 'clean', 'infected', 'error'
    scan_date TIMESTAMP WITH TIME ZONE,
    
    -- Soft Delete
    deleted_at TIMESTAMP WITH TIME ZONE,
    deleted_by UUID REFERENCES users(id),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_file_uploads_institute ON file_uploads(institute_id);
CREATE INDEX idx_file_uploads_uploader ON file_uploads(uploaded_by);
CREATE INDEX idx_file_uploads_entity ON file_uploads(entity_type, entity_id);
CREATE INDEX idx_file_uploads_created ON file_uploads(created_at DESC);
CREATE INDEX idx_file_uploads_active ON file_uploads(id) WHERE deleted_at IS NULL;

-- ============================================================================
-- SYSTEM SETTINGS TABLE
-- ============================================================================

CREATE TABLE system_settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    category VARCHAR(50), -- 'email', 'payment', 'security', 'general'
    is_public BOOLEAN DEFAULT false, -- Can be accessed by frontend
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_by UUID REFERENCES super_admins(id)
);

-- Indexes
CREATE INDEX idx_system_settings_category ON system_settings(category);
CREATE INDEX idx_system_settings_public ON system_settings(is_public) WHERE is_public = true;

-- ============================================================================
-- SCHEDULED TASKS TABLE
-- ============================================================================

CREATE TABLE scheduled_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Task Details
    task_name VARCHAR(100) NOT NULL,
    task_type VARCHAR(50) NOT NULL, -- 'process_salaries', 'send_reminders', 'cleanup_old_data'
    description TEXT,
    
    -- Schedule
    schedule_cron VARCHAR(100), -- Cron expression: '0 0 1 * *' (monthly)
    timezone VARCHAR(50) DEFAULT 'UTC',
    
    -- Execution
    last_run_at TIMESTAMP WITH TIME ZONE,
    last_run_status VARCHAR(20), -- 'success', 'failed', 'partial'
    last_run_duration_seconds INTEGER,
    last_run_result JSONB,
    
    next_run_at TIMESTAMP WITH TIME ZONE,
    
    -- Configuration
    config JSONB DEFAULT '{}',
    
    -- Status
    is_enabled BOOLEAN DEFAULT true,
    is_running BOOLEAN DEFAULT false,
    
    -- Error Handling
    consecutive_failures INTEGER DEFAULT 0,
    max_consecutive_failures INTEGER DEFAULT 3,
    error_message TEXT,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_scheduled_tasks_next_run ON scheduled_tasks(next_run_at) 
    WHERE is_enabled = true AND is_running = false;
CREATE INDEX idx_scheduled_tasks_type ON scheduled_tasks(task_type);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_notifications_updated_at
    BEFORE UPDATE ON notifications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at
    BEFORE UPDATE ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_updated_at
    BEFORE UPDATE ON attendance
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sessions_updated_at
    BEFORE UPDATE ON user_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_email_queue_updated_at
    BEFORE UPDATE ON email_queue
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_file_uploads_updated_at
    BEFORE UPDATE ON file_uploads
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_settings_updated_at
    BEFORE UPDATE ON system_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scheduled_tasks_updated_at
    BEFORE UPDATE ON scheduled_tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    UPDATE user_sessions 
    SET is_active = false, revoked = true, revoked_reason = 'expired'
    WHERE expires_at < CURRENT_TIMESTAMP AND is_active = true;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Function to mark messages as read
CREATE OR REPLACE FUNCTION mark_message_as_read(message_id UUID, user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE messages 
    SET is_read = true, read_at = CURRENT_TIMESTAMP, status = 'read'
    WHERE id = message_id AND recipient_id = user_id AND is_read = false;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Function to get unread notification count
CREATE OR REPLACE FUNCTION get_unread_notification_count(p_user_id UUID)
RETURNS INTEGER AS $$
BEGIN
    RETURN (
        SELECT COUNT(*) 
        FROM notifications 
        WHERE user_id = p_user_id 
        AND is_read = false 
        AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
    );
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE notifications IS 'User notifications for various system events';
COMMENT ON TABLE messages IS 'Messaging system for communication between users';
COMMENT ON TABLE attendance IS 'Student attendance tracking for courses';
COMMENT ON TABLE user_sessions IS 'Active user sessions for authentication';
COMMENT ON TABLE email_queue IS 'Queue for outgoing emails with retry mechanism';
COMMENT ON TABLE file_uploads IS 'Metadata for all uploaded files in the system';
COMMENT ON TABLE system_settings IS 'System-wide configuration settings';
COMMENT ON TABLE scheduled_tasks IS 'Scheduled background tasks and cron jobs';
