-- ============================================================================
-- Classera Educational Platform - Indexes & Performance Optimization
-- Description: Additional composite indexes and performance optimizations
-- ============================================================================

-- ============================================================================
-- COMPOSITE INDEXES FOR COMMON QUERIES
-- ============================================================================

-- User authentication lookups
CREATE INDEX idx_users_email_active ON users(email, is_active) WHERE is_active = true;
CREATE INDEX idx_users_type_active ON users(user_type, is_active) WHERE is_active = true;

-- Institute-related queries
CREATE INDEX idx_institutes_active_status ON institutes(is_active, subscription_status) 
    WHERE is_active = true;
CREATE INDEX idx_institutes_expiry_status ON institutes(subscription_expiry_date, subscription_status) 
    WHERE subscription_status = 'active';

-- Course queries
CREATE INDEX idx_courses_institute_status ON courses(institute_id, status, is_visible) 
    WHERE status = 'published' AND is_visible = true;
CREATE INDEX idx_courses_teacher_dates ON courses(teacher_id, start_date, end_date) 
    WHERE status IN ('published', 'in_progress');

-- Enrollment queries
CREATE INDEX idx_enrollments_student_status ON course_enrollments(student_id, enrollment_status) 
    WHERE enrollment_status IN ('enrolled', 'in_progress');
CREATE INDEX idx_enrollments_course_payment ON course_enrollments(course_id, payment_status) 
    WHERE payment_status != 'paid';

-- Financial queries
CREATE INDEX idx_transactions_institute_date_type ON accounting_transactions(
    institute_id, transaction_date DESC, transaction_type
);
CREATE INDEX idx_student_payments_institute_date ON student_payments(
    institute_id, payment_date DESC
) WHERE payment_status = 'completed';

-- Exam queries
CREATE INDEX idx_exams_course_status_date ON exams(course_id, status, exam_date) 
    WHERE status = 'published';
CREATE INDEX idx_attempts_student_exam_status ON exam_attempts(
    student_id, exam_id, status
);

-- Full-text search indexes (using GIN)
CREATE INDEX idx_courses_fulltext ON courses 
    USING GIN(to_tsvector('english', title || ' ' || COALESCE(description, '')));

CREATE INDEX idx_blog_posts_fulltext ON blog_posts 
    USING GIN(to_tsvector('english', title || ' ' || COALESCE(content, '')));

CREATE INDEX idx_resource_library_fulltext ON resource_library 
    USING GIN(to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- Array indexes
CREATE INDEX idx_courses_tags ON courses USING GIN(tags);
CREATE INDEX idx_resource_tags ON resource_library USING GIN(tags);
CREATE INDEX idx_blog_tags ON blog_posts USING GIN(tags);

-- JSONB indexes
CREATE INDEX idx_institutes_branding ON institutes USING GIN(branding_config);
CREATE INDEX idx_promotional_pages_features ON promotional_pages USING GIN(features_json);
CREATE INDEX idx_users_preferences ON users USING GIN(preferences);

-- ============================================================================
-- PARTIAL INDEXES FOR SPECIFIC USE CASES
-- ============================================================================

-- Active students only
CREATE INDEX idx_students_active_institute ON students(institute_id, enrollment_date) 
    WHERE is_active = true AND registration_status = 'active';

-- Pending registration forms
CREATE INDEX idx_registration_pending ON student_registration_forms(institute_id, submitted_at DESC) 
    WHERE status = 'pending';

-- Unpaid invoices
CREATE INDEX idx_invoices_unpaid ON invoices(institute_id, due_date) 
    WHERE payment_status IN ('unpaid', 'partial', 'overdue');

-- Upcoming exams (commented - CURRENT_DATE is not immutable)
-- CREATE INDEX idx_exams_upcoming ON exams(course_id, exam_date) 
--     WHERE status = 'published' AND exam_date >= CURRENT_DATE;

-- In-progress assignments (commented - CURRENT_DATE is not immutable)
-- CREATE INDEX idx_assignments_active_due ON assignments(course_id, due_date) 
--     WHERE is_active = true AND due_date >= CURRENT_DATE;

-- Ungraded submissions
CREATE INDEX idx_submissions_ungraded ON assignment_submissions(assignment_id, submitted_at DESC) 
    WHERE status = 'submitted';

-- ============================================================================
-- STATISTICS
-- ============================================================================

-- Analyze all tables to update statistics
ANALYZE super_admins;
ANALYZE institutes;
ANALYZE institute_subscriptions;
ANALYZE users;
ANALYZE institute_managers;
ANALYZE teachers;
ANALYZE students;
ANALYZE courses;
ANALYZE course_enrollments;
ANALYZE course_materials;
ANALYZE assignments;
ANALYZE assignment_submissions;
ANALYZE exams;
ANALYZE exam_questions;
ANALYZE exam_attempts;
ANALYZE exam_answers;
ANALYZE certificates;
ANALYZE accounting_transactions;
ANALYZE teacher_salaries;
ANALYZE student_payments;
ANALYZE invoices;
ANALYZE resource_library;
ANALYZE promotional_pages;
ANALYZE promotional_courses;
ANALYZE blog_posts;
ANALYZE testimonials;

-- ============================================================================
-- VACUUM (for maintenance)
-- ============================================================================

-- Note: Run these periodically in production
-- VACUUM ANALYZE users;
-- VACUUM ANALYZE courses;
-- VACUUM ANALYZE course_enrollments;
-- VACUUM ANALYZE accounting_transactions;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON INDEX idx_courses_fulltext IS 'Full-text search index for course titles and descriptions';
COMMENT ON INDEX idx_enrollments_student_status IS 'Optimize student dashboard course listing';
COMMENT ON INDEX idx_transactions_institute_date_type IS 'Optimize financial reports by date range';
