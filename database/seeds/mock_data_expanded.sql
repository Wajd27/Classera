-- ============================================================================
-- Classera — Expanded mock data (run AFTER sample_data.sql and schema 09)
-- Adds: course sessions, student payments, exams, assignments, certificates,
--       blog posts, testimonials for local / staging testing.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Course sessions (ABC Academy — Web Development + React)
-- ---------------------------------------------------------------------------
INSERT INTO course_sessions (
    id, course_id, institute_id, session_number, title, topics, session_type,
    meeting_url, scheduled_date, start_time, end_time,
    dial_in_numbers, materials_urls, co_instructors, instructor_id, status
) VALUES
(
    's1010101-0101-0101-0101-010101010101',
    'f1111111-1111-1111-1111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    1,
    'Week 1 — HTML structure',
    ARRAY['doctype', 'semantic tags'],
    'virtual',
    'https://meet.example.com/web101-w1',
    CURRENT_DATE + INTERVAL '2 days',
    '09:00:00',
    '10:30:00',
    ARRAY[]::text[],
    ARRAY[]::text[],
    ARRAY[]::uuid[],
    'd1111111-1111-1111-1111-111111111111',
    'scheduled'
),
(
    's1010101-0101-0101-0101-010101010102',
    'f1111111-1111-1111-1111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    2,
    'Week 2 — CSS layout',
    ARRAY['flexbox', 'grid'],
    'hybrid',
    'https://meet.example.com/web101-w2',
    CURRENT_DATE + INTERVAL '9 days',
    '09:00:00',
    '11:00:00',
    ARRAY[]::text[],
    ARRAY[]::text[],
    ARRAY[]::uuid[],
    'd1111111-1111-1111-1111-111111111111',
    'scheduled'
),
(
    's2020202-0202-0202-0202-020202020201',
    'f2222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    1,
    'React components deep dive',
    ARRAY['hooks', 'composition'],
    'virtual',
    'https://meet.example.com/react201-w1',
    CURRENT_DATE + INTERVAL '5 days',
    '14:00:00',
    '16:00:00',
    ARRAY[]::text[],
    ARRAY[]::text[],
    ARRAY[]::uuid[],
    'd1111111-1111-1111-1111-111111111111',
    'in_progress'
),
(
    's3030303-0303-0303-0303-030303030301',
    'f4444444-4444-4444-4444-444444444444',
    '22222222-2222-2222-2222-222222222222',
    1,
    'Marketing funnel basics',
    ARRAY['awareness', 'conversion'],
    'physical',
    NULL,
    CURRENT_DATE + INTERVAL '1 day',
    '10:00:00',
    '12:00:00',
    ARRAY[]::text[],
    ARRAY[]::text[],
    ARRAY[]::uuid[],
    'd3333333-3333-3333-3333-333333333333',
    'scheduled'
);

-- ---------------------------------------------------------------------------
-- Student payments
-- ---------------------------------------------------------------------------
INSERT INTO student_payments (
    id, student_id, institute_id, course_id, amount, currency, payment_type,
    description, payment_date, payment_method, payment_status
) VALUES
(
    'p1111111-1111-1111-1111-111111111101',
    'e1111111-1111-1111-1111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    'f1111111-1111-1111-1111-111111111111',
    999.00,
    'SAR',
    'course_fee',
    'Web Development tuition',
    CURRENT_DATE - INTERVAL '14 days',
    'bank_transfer',
    'paid'
),
(
    'p1111111-1111-1111-1111-111111111102',
    'e2222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'f1111111-1111-1111-1111-111111111111',
    500.00,
    'SAR',
    'course_fee',
    'Partial installment',
    CURRENT_DATE - INTERVAL '7 days',
    'card',
    'partial'
),
(
    'p2222222-2222-2222-2222-222222222201',
    'e4444444-4444-4444-4444-444444444444',
    '22222222-2222-2222-2222-222222222222',
    'f4444444-4444-4444-4444-444444444444',
    699.00,
    'USD',
    'course_fee',
    'Digital Marketing',
    CURRENT_DATE - INTERVAL '3 days',
    'cash',
    'paid'
);

-- ---------------------------------------------------------------------------
-- Exams
-- ---------------------------------------------------------------------------
INSERT INTO exams (
    id, course_id, institute_id, title, description, exam_type,
    exam_date, duration_minutes, total_marks, passing_marks, status, created_by
) VALUES
(
    'x1111111-1111-1111-1111-111111111101',
    'f1111111-1111-1111-1111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    'WEB101 Midterm',
    'HTML & CSS fundamentals',
    'midterm',
    CURRENT_TIMESTAMP + INTERVAL '10 days',
    60,
    100.00,
    50.00,
    'published',
    'b0000000-0000-0000-0000-000000000001'
),
(
    'x2222222-2222-2222-2222-222222222201',
    'f3333333-3333-3333-3333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    'MATH101 Quiz 1',
    'Limits and continuity',
    'quiz',
    CURRENT_TIMESTAMP + INTERVAL '5 days',
    30,
    20.00,
    12.00,
    'draft',
    'b0000000-0000-0000-0000-000000000002'
);

-- ---------------------------------------------------------------------------
-- Assignments + one submission
-- ---------------------------------------------------------------------------
INSERT INTO assignments (
    id, course_id, title, description, attachment_urls, max_score, due_date, created_by
) VALUES
(
    'as111111-1111-1111-1111-111111111101',
    'f1111111-1111-1111-1111-111111111111',
    'Build a landing page',
    'Semantic HTML + responsive CSS',
    ARRAY[]::text[],
    100.00,
    CURRENT_TIMESTAMP + INTERVAL '7 days',
    'b0000000-0000-0000-0000-000000000001'
);

INSERT INTO assignment_submissions (
    assignment_id, student_id, submission_text, submission_file_urls, status, score, graded_by
) VALUES
(
    'as111111-1111-1111-1111-111111111101',
    'e1111111-1111-1111-1111-111111111111',
    'https://github.com/example/student-landing',
    ARRAY[]::text[],
    'graded',
    88.00,
    'd1111111-1111-1111-1111-111111111111'
);

-- ---------------------------------------------------------------------------
-- Certificates
-- ---------------------------------------------------------------------------
INSERT INTO certificates (
    id, institute_id, student_id, course_id, certificate_code, title,
    issue_date, verified, issued_by
) VALUES
(
    'ce111111-1111-1111-1111-111111111101',
    '11111111-1111-1111-1111-111111111111',
    'e3333333-3333-3333-3333-333333333333',
    'f2222222-2222-2222-2222-222222222222',
    'CERT-ABC-2025-0001',
    'React.js Masterclass — Completion',
    CURRENT_DATE - INTERVAL '1 day',
    true,
    'b0000000-0000-0000-0000-000000000001'
);

-- ---------------------------------------------------------------------------
-- Blog + testimonials (per institute)
-- ---------------------------------------------------------------------------
INSERT INTO blog_posts (
    id, institute_id, title, slug, excerpt, content, tags, meta_keywords,
    author_id, status, published_at
) VALUES
(
    'bl111111-1111-1111-1111-111111111101',
    '11111111-1111-1111-1111-111111111111',
    'Why we teach project-first',
    'why-project-first',
    'Students ship real apps earlier.',
    'Full article body placeholder for UI testing.',
    ARRAY['pedagogy', 'projects']::text[],
    ARRAY[]::text[],
    'a0000000-0000-0000-0000-000000000001',
    'published',
    CURRENT_TIMESTAMP
);

INSERT INTO testimonials (
    id, institute_id, author_name, author_title, content, rating, is_featured, is_visible, is_approved
) VALUES
(
    'te111111-1111-1111-1111-111111111101',
    '11111111-1111-1111-1111-111111111111',
    'Noura Al-Mutairi',
    'Graduate',
    'Great instructors and clear curriculum.',
    4.80,
    true,
    true,
    true
),
(
    'te222222-2222-2222-2222-222222222201',
    '22222222-2222-2222-2222-222222222222',
    'Faisal Rahman',
    'Student',
    'Digital marketing course exceeded expectations.',
    4.60,
    true,
    true,
    true
);
