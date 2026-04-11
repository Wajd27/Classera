-- ============================================================================
-- Classera Educational Platform - Seed Data for Testing
-- Description: Sample data for all tables to test functionality
-- ============================================================================

-- ============================================================================
-- 1. SUPER ADMIN
-- ============================================================================

INSERT INTO super_admins (id, email, password_hash, full_name, phone, is_active) VALUES
('00000000-0000-0000-0000-000000000001', 'admin@classera.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Super Admin', '+1234567890', true);
-- Password: Admin@123

-- ============================================================================
-- 2. INSTITUTES
-- ============================================================================

INSERT INTO institutes (id, name, slug, subscription_status, subscription_plan, subscription_start_date, subscription_expiry_date, email, phone, city, country, is_active, created_by) VALUES
('11111111-1111-1111-1111-111111111111', 'ABC Academy', 'abc-academy', 'active', 'premium', '2024-01-01', '2025-12-31', 'contact@abc-academy.com', '+9665012345678', 'Riyadh', 'Saudi Arabia', true, '00000000-0000-0000-0000-000000000001'),
('22222222-2222-2222-2222-222222222222', 'XYZ Institute', 'xyz-institute', 'active', 'standard', '2024-01-01', '2025-12-31', 'info@xyz-institute.com', '+9665098765432', 'Jeddah', 'Saudi Arabia', true, '00000000-0000-0000-0000-000000000001'),
('33333333-3333-3333-3333-333333333333', 'Tech Learning Center', 'tech-learning', 'trial', 'basic', '2025-01-01', '2025-02-01', 'hello@techlearning.com', '+9665011112222', 'Dubai', 'UAE', true, '00000000-0000-0000-0000-000000000001');

-- ============================================================================
-- 3. USERS (Managers, Teachers, Students)
-- ============================================================================

-- Institute Managers
INSERT INTO users (id, email, password_hash, full_name, phone, user_type, is_active) VALUES
('a0000000-0000-0000-0000-000000000001', 'manager1@abc.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Ahmed Al-Salem', '+9665011111111', 'institute_manager', true),
('a0000000-0000-0000-0000-000000000002', 'manager2@xyz.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Sarah Mohammed', '+9665022222222', 'institute_manager', true);
-- Password: Manager@123

-- Teachers
INSERT INTO users (id, email, password_hash, full_name, phone, user_type, is_active) VALUES
('b0000000-0000-0000-0000-000000000001', 'teacher1@abc.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Dr. Khalid Hassan', '+9665031111111', 'teacher', true),
('b0000000-0000-0000-0000-000000000002', 'teacher2@abc.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Dr. Fatima Ali', '+9665032222222', 'teacher', true),
('b0000000-0000-0000-0000-000000000003', 'teacher3@xyz.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Mr. Omar Abdullah', '+9665033333333', 'teacher', true);
-- Password: Teacher@123

-- Students
INSERT INTO users (id, email, password_hash, full_name, phone, date_of_birth, gender, user_type, is_active) VALUES
('c0000000-0000-0000-0000-000000000001', 'student1@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Mohammed Ahmed', '+9665041111111', '2000-03-15', 'male', 'student', true),
('c0000000-0000-0000-0000-000000000002', 'student2@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Aisha Hassan', '+9665042222222', '2001-07-22', 'female', 'student', true),
('c0000000-0000-0000-0000-000000000003', 'student3@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Ali Ibrahim', '+9665043333333', '1999-11-10', 'male', 'student', true),
('c0000000-0000-0000-0000-000000000004', 'student4@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Layla Khaled', '+9665044444444', '2002-01-05', 'female', 'student', true),
('c0000000-0000-0000-0000-000000000005', 'student5@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5I2yUqi1bWvnO', 'Youssef Nasser', '+9665045555555', '2000-09-18', 'male', 'student', true);
-- Password: Student@123

-- ============================================================================
-- 4. INSTITUTE MANAGERS
-- ============================================================================

INSERT INTO institute_managers (user_id, institute_id, role, is_primary, is_active) VALUES
('a0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'owner', true, true),
('a0000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'owner', true, true);

-- ============================================================================
-- 5. TEACHERS
-- ============================================================================
-- Each row is a teacher profile for an institute. The app uses teachers.id (not users.id)
-- for courses.teacher_id and the New course teacher dropdown.

INSERT INTO teachers (id, user_id, institute_id, specialization, hire_date, employment_status, salary_amount, is_active) VALUES
('d1111111-1111-1111-1111-111111111111', 'b0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Computer Science', '2023-09-01', 'active', 8000.00, true),
('d2222222-2222-2222-2222-222222222222', 'b0000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Mathematics', '2023-09-01', 'active', 7500.00, true),
('d3333333-3333-3333-3333-333333333333', 'b0000000-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'Business', '2024-01-15', 'active', 7000.00, true);

-- ============================================================================
-- 6. STUDENTS
-- ============================================================================

INSERT INTO students (id, user_id, institute_id, registration_source, registration_status, enrollment_date, is_active) VALUES
('e1111111-1111-1111-1111-111111111111', 'c0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'institute_added', 'active', '2024-01-15', true),
('e2222222-2222-2222-2222-222222222222', 'c0000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'self_registration', 'active', '2024-01-20', true),
('e3333333-3333-3333-3333-333333333333', 'c0000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'institute_added', 'active', '2024-02-01', true),
('e4444444-4444-4444-4444-444444444444', 'c0000000-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', 'self_registration', 'active', '2024-01-10', true),
('e5555555-5555-5555-5555-555555555555', 'c0000000-0000-0000-0000-000000000005', '22222222-2222-2222-2222-222222222222', 'institute_added', 'active', '2024-02-15', true);

-- ============================================================================
-- 7. COURSES
-- ============================================================================

INSERT INTO courses (id, institute_id, teacher_id, title, code, description, course_type, start_date, end_date, duration_weeks, max_students, price, status, is_visible) VALUES
('f1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 'Web Development Fundamentals', 'WEB101', 'Learn HTML, CSS, and JavaScript basics', 'regular', '2025-02-01', '2025-05-31', 16, 30, 999.00, 'published', true),
('f2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 'React.js Masterclass', 'REACT201', 'Advanced React development', 'intensive', '2025-03-01', '2025-04-30', 8, 20, 1499.00, 'published', true),
('f3333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222', 'Mathematics for Engineers', 'MATH101', 'Calculus and Linear Algebra', 'regular', '2025-02-15', '2025-06-15', 18, 40, 799.00, 'published', true),
('f4444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222', 'd3333333-3333-3333-3333-333333333333', 'Digital Marketing', 'MKT101', 'Complete digital marketing course', 'regular', '2025-02-01', '2025-05-01', 12, 25, 699.00, 'published', true);

-- ============================================================================
-- 8. COURSE ENROLLMENTS
-- ============================================================================

INSERT INTO course_enrollments (student_id, course_id, enrollment_status, progress_percentage, payment_status) VALUES
('e1111111-1111-1111-1111-111111111111', 'f1111111-1111-1111-1111-111111111111', 'in_progress', 35.5, 'paid'),
('e1111111-1111-1111-1111-111111111111', 'f3333333-3333-3333-3333-333333333333', 'in_progress', 22.0, 'paid'),
('e2222222-2222-2222-2222-222222222222', 'f1111111-1111-1111-1111-111111111111', 'in_progress', 45.0, 'paid'),
('e2222222-2222-2222-2222-222222222222', 'f2222222-2222-2222-2222-222222222222', 'enrolled', 0.0, 'paid'),
('e3333333-3333-3333-3333-333333333333', 'f2222222-2222-2222-2222-222222222222', 'in_progress', 15.5, 'paid'),
('e4444444-4444-4444-4444-444444444444', 'f4444444-4444-4444-4444-444444444444', 'in_progress', 50.0, 'paid'),
('e5555555-5555-5555-5555-555555555555', 'f4444444-4444-4444-4444-444444444444', 'in_progress', 38.5, 'paid');

-- ============================================================================
-- 9. COURSE MATERIALS
-- ============================================================================

INSERT INTO course_materials (course_id, title, description, material_type, file_url, module_name, lesson_number, is_downloadable, is_active) VALUES
('f1111111-1111-1111-1111-111111111111', 'Introduction to HTML', 'Learn basic HTML structure', 'video', '/materials/web101/intro-html.mp4', 'Module 1: HTML Basics', 1, true, true),
('f1111111-1111-1111-1111-111111111111', 'HTML Elements Reference', 'Complete HTML elements guide', 'pdf', '/materials/web101/html-reference.pdf', 'Module 1: HTML Basics', 2, true, true),
('f1111111-1111-1111-1111-111111111111', 'CSS Fundamentals', 'Introduction to CSS styling', 'video', '/materials/web101/css-basics.mp4', 'Module 2: CSS', 1, true, true),
('f2222222-2222-2222-2222-222222222222', 'React Components', 'Understanding React components', 'video', '/materials/react201/components.mp4', 'Module 1: React Basics', 1, true, true),
('f3333333-3333-3333-3333-333333333333', 'Calculus Introduction', 'Limits and derivatives', 'pdf', '/materials/math101/calculus-intro.pdf', 'Module 1: Calculus', 1, true, true);

-- ============================================================================
-- 10. NOTIFICATIONS
-- ============================================================================

INSERT INTO notifications (user_id, institute_id, type, title, message, action_url, is_read, priority) VALUES
('c0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'course_enrollment', 'Welcome to Web Development!', 'You have been successfully enrolled in Web Development Fundamentals', '/student/courses/f1111111-1111-1111-1111-111111111111', false, 5),
('c0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'exam_reminder', 'Exam Tomorrow', 'Web Development midterm exam is scheduled for tomorrow at 10:00 AM', '/student/exams', false, 8),
('c0000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'assignment_due', 'Assignment Due Soon', 'Your CSS assignment is due in 2 days', '/student/assignments', false, 7),
('b0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'announcement', 'New Student Enrolled', '3 new students enrolled in your courses', '/teacher/students', true, 3);

-- ============================================================================
-- 11. MESSAGES
-- ============================================================================

INSERT INTO messages (sender_id, recipient_id, institute_id, course_id, subject, content, is_read) VALUES
('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'f1111111-1111-1111-1111-111111111111', 'Question about Assignment 3', 'Dear Dr. Khalid, I have a question about the JavaScript assignment...', true),
('b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'f1111111-1111-1111-1111-111111111111', 'RE: Question about Assignment 3', 'Hi Mohammed, here is the answer to your question...', false),
('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'f1111111-1111-1111-1111-111111111111', 'Extension Request', 'Could I get an extension for the final project?', false);

-- ============================================================================
-- 12. ATTENDANCE
-- ============================================================================

INSERT INTO attendance (course_id, student_id, institute_id, attendance_date, status, marked_by) VALUES
('f1111111-1111-1111-1111-111111111111', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', '2025-02-01', 'present', 'b0000000-0000-0000-0000-000000000001'),
('f1111111-1111-1111-1111-111111111111', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', '2025-02-03', 'present', 'b0000000-0000-0000-0000-000000000001'),
('f1111111-1111-1111-1111-111111111111', 'e2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', '2025-02-01', 'late', 'b0000000-0000-0000-0000-000000000001'),
('f1111111-1111-1111-1111-111111111111', 'e2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', '2025-02-03', 'present', 'b0000000-0000-0000-0000-000000000001'),
('f4444444-4444-4444-4444-444444444444', 'e4444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222', '2025-02-01', 'present', 'b0000000-0000-0000-0000-000000000003');

-- ============================================================================
-- 13. SYSTEM SETTINGS
-- ============================================================================

INSERT INTO system_settings (key, value, description, category, is_public) VALUES
('site_name', '"Classera"', 'Platform name', 'general', true),
('support_email', '"support@classera.com"', 'Support contact email', 'general', true),
('max_file_upload_mb', '100', 'Maximum file upload size in MB', 'files', false),
('session_timeout_minutes', '120', 'Session timeout duration', 'security', false),
('enable_registration', 'true', 'Allow new user registration', 'general', false);

-- ============================================================================
-- 14. SCHEDULED TASKS
-- ============================================================================

INSERT INTO scheduled_tasks (task_name, task_type, description, schedule_cron, is_enabled) VALUES
('Monthly Salary Processing', 'process_salaries', 'Process teacher salaries on the 1st of each month', '0 0 1 * *', true),
('Exam Reminders', 'send_reminders', 'Send exam reminders to students', '0 9 * * *', true),
('Cleanup Old Sessions', 'cleanup_sessions', 'Remove expired user sessions', '0 2 * * *', true),
('Send Newsletter', 'send_newsletter', 'Send weekly newsletter to subscribers', '0 10 * * 1', false);

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Count records in each table
-- SELECT 'super_admins' as table_name, COUNT(*) as count FROM super_admins
-- UNION ALL SELECT 'institutes', COUNT(*) FROM institutes
-- UNION ALL SELECT 'users', COUNT(*) FROM users
-- UNION ALL SELECT 'teachers', COUNT(*) FROM teachers
-- UNION ALL SELECT 'students', COUNT(*) FROM students
-- UNION ALL SELECT 'courses', COUNT(*) FROM courses
-- UNION ALL SELECT 'course_enrollments', COUNT(*) FROM course_enrollments
-- UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
-- UNION ALL SELECT 'messages', COUNT(*) FROM messages
-- UNION ALL SELECT 'attendance', COUNT(*) FROM attendance;
