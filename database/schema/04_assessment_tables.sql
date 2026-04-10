-- ============================================================================
-- Classera Educational Platform - Assessment Tables
-- Description: Exams, questions, attempts, and answers
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE exam_type_enum AS ENUM (
    'quiz',
    'midterm',
    'final',
    'practice',
    'placement'
);

CREATE TYPE question_type_enum AS ENUM (
    'multiple_choice',
    'true_false',
    'short_answer',
    'essay',
    'fill_blank',
    'matching'
);

CREATE TYPE exam_status_enum AS ENUM (
    'draft',
    'published',
    'in_progress',
    'completed',
    'archived'
);

CREATE TYPE attempt_status_enum AS ENUM (
    'in_progress',
    'submitted',
    'graded',
    'expired'
);

-- ============================================================================
-- EXAMS TABLE
-- ============================================================================

CREATE TABLE exams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Exam Information
    title VARCHAR(255) NOT NULL,
    description TEXT,
    instructions TEXT,
    
    -- Type & Configuration
    exam_type exam_type_enum DEFAULT 'quiz',
    
    -- Scheduling
    available_from TIMESTAMP WITH TIME ZONE,
    available_until TIMESTAMP WITH TIME ZONE,
    exam_date TIMESTAMP WITH TIME ZONE,
    duration_minutes INTEGER NOT NULL DEFAULT 60,
    
    -- Grading
    total_marks DECIMAL(6, 2) NOT NULL DEFAULT 100.00,
    passing_marks DECIMAL(6, 2) NOT NULL DEFAULT 50.00,
    weight_in_course DECIMAL(5, 2) DEFAULT 1.00, -- Weight in final course grade
    
    -- Attempt Settings
    max_attempts INTEGER DEFAULT 1,
    allow_review BOOLEAN DEFAULT true, -- Allow students to review after submission
    show_correct_answers BOOLEAN DEFAULT false,
    show_score_immediately BOOLEAN DEFAULT true,
    
    -- Randomization
    randomize_questions BOOLEAN DEFAULT false,
    randomize_answers BOOLEAN DEFAULT false,
    questions_per_attempt INTEGER, -- Null = all questions
    
    -- Proctoring
    require_webcam BOOLEAN DEFAULT false,
    require_lockdown_browser BOOLEAN DEFAULT false,
    enable_auto_submit BOOLEAN DEFAULT true, -- Auto-submit when time expires
    
    -- Status
    status exam_status_enum DEFAULT 'draft',
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP WITH TIME ZONE,
    created_by UUID REFERENCES users(id)
);

-- Indexes for exams
CREATE INDEX idx_exams_course ON exams(course_id);
CREATE INDEX idx_exams_institute ON exams(institute_id);
CREATE INDEX idx_exams_type ON exams(exam_type);
CREATE INDEX idx_exams_status ON exams(status);
CREATE INDEX idx_exams_date ON exams(exam_date);
CREATE INDEX idx_exams_available ON exams(available_from, available_until);

-- ============================================================================
-- EXAM QUESTIONS TABLE
-- ============================================================================

CREATE TABLE exam_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    
    -- Question Content
    question_text TEXT NOT NULL,
    question_type question_type_enum NOT NULL,
    
    -- Points
    points DECIMAL(5, 2) NOT NULL DEFAULT 1.00,
    
    -- Order
    order_index INTEGER DEFAULT 0,
    
    -- Multiple Choice / True-False Options
    options JSONB, -- Array of options: [{"id": "a", "text": "Option A", "is_correct": true}, ...]
    
    -- Correct Answer (for non-MC questions)
    correct_answer TEXT,
    
    -- Answer Key (for matching, fill-in-blanks)
    answer_key JSONB,
    
    -- Grading
    case_sensitive BOOLEAN DEFAULT false,
    partial_credit BOOLEAN DEFAULT false,
    
    -- Media
    image_url TEXT,
    video_url TEXT,
    
    -- Explanation
    explanation TEXT, -- Shown after submission if enabled
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for questions
CREATE INDEX idx_questions_exam ON exam_questions(exam_id);
CREATE INDEX idx_questions_type ON exam_questions(question_type);
CREATE INDEX idx_questions_order ON exam_questions(order_index);

-- ============================================================================
-- EXAM ATTEMPTS TABLE
-- ============================================================================

CREATE TABLE exam_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    
    -- Attempt Information
    attempt_number INTEGER NOT NULL DEFAULT 1,
    
    -- Timing
    start_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP WITH TIME ZONE,
    duration_seconds INTEGER, -- Actual time taken
    
    -- Scoring
    total_score DECIMAL(6, 2) DEFAULT 0.00,
    percentage DECIMAL(5, 2) DEFAULT 0.00,
    passed BOOLEAN,
    
    -- Question Selection (for randomized exams)
    selected_questions UUID[], -- Array of question IDs shown in this attempt
    
    -- Status
    status attempt_status_enum DEFAULT 'in_progress',
    
    -- Proctoring Data
    ip_address INET,
    user_agent TEXT,
    proctoring_data JSONB, -- Webcam snapshots, violations, etc.
    
    -- Flags
    is_late BOOLEAN DEFAULT false,
    flagged_for_review BOOLEAN DEFAULT false,
    flag_reason TEXT,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMP WITH TIME ZONE,
    graded_at TIMESTAMP WITH TIME ZONE,
    graded_by UUID REFERENCES users(id)
);

-- Indexes for attempts
CREATE INDEX idx_attempts_exam ON exam_attempts(exam_id);
CREATE INDEX idx_attempts_student ON exam_attempts(student_id);
CREATE INDEX idx_attempts_status ON exam_attempts(status);
CREATE INDEX idx_attempts_date ON exam_attempts(start_time);

-- Unique constraint for attempt number per student per exam
CREATE UNIQUE INDEX idx_attempts_unique ON exam_attempts(exam_id, student_id, attempt_number);

-- ============================================================================
-- EXAM ANSWERS TABLE
-- ============================================================================

CREATE TABLE exam_answers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    attempt_id UUID NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE,
    
    -- Answer
    answer_text TEXT,
    selected_option_id VARCHAR(10), -- For multiple choice (a, b, c, d)
    answer_data JSONB, -- For complex answer types (matching, etc.)
    
    -- Grading
    is_correct BOOLEAN,
    points_awarded DECIMAL(5, 2) DEFAULT 0.00,
    auto_graded BOOLEAN DEFAULT false,
    
    -- Teacher Feedback
    feedback TEXT,
    
    -- Timestamps
    answered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for answers
CREATE INDEX idx_answers_attempt ON exam_answers(attempt_id);
CREATE INDEX idx_answers_question ON exam_answers(question_id);

-- Unique answer per question per attempt
CREATE UNIQUE INDEX idx_answers_unique ON exam_answers(attempt_id, question_id);

-- ============================================================================
-- CERTIFICATES TABLE
-- ============================================================================

CREATE TABLE certificates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    
    -- Certificate Information
    certificate_code VARCHAR(100) UNIQUE NOT NULL, -- Unique verification code
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Template
    template_id VARCHAR(100), -- Reference to certificate template
    template_data JSONB, -- Data to populate template
    
    -- File
    certificate_file_url TEXT, -- PDF or image of certificate
    
    -- Issue Information
    issue_date DATE NOT NULL,
    expiry_date DATE, -- For certifications that expire
    
    -- Verification
    verified BOOLEAN DEFAULT true,
    verification_url TEXT, -- Public URL to verify certificate
    
    -- Grade Information (if applicable)
    final_grade DECIMAL(5, 2),
    honors VARCHAR(50), -- e.g., "With Distinction", "Cum Laude"
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    revoked BOOLEAN DEFAULT false,
    revoked_reason TEXT,
    revoked_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    issued_by UUID REFERENCES users(id)
);

-- Indexes for certificates
CREATE INDEX idx_certificates_institute ON certificates(institute_id);
CREATE INDEX idx_certificates_student ON certificates(student_id);
CREATE INDEX idx_certificates_course ON certificates(course_id);
CREATE INDEX idx_certificates_code ON certificates(certificate_code);
CREATE INDEX idx_certificates_date ON certificates(issue_date);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_exams_updated_at
    BEFORE UPDATE ON exams
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_questions_updated_at
    BEFORE UPDATE ON exam_questions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attempts_updated_at
    BEFORE UPDATE ON exam_attempts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_answers_updated_at
    BEFORE UPDATE ON exam_answers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_certificates_updated_at
    BEFORE UPDATE ON certificates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to generate unique certificate code
CREATE OR REPLACE FUNCTION generate_certificate_code()
RETURNS VARCHAR(100) AS $$
DECLARE
    new_code VARCHAR(100);
    code_exists BOOLEAN;
BEGIN
    LOOP
        -- Generate code: CERT-YYYYMMDD-XXXXXX (random 6 chars)
        new_code := 'CERT-' || 
                    TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '-' || 
                    UPPER(SUBSTR(MD5(RANDOM()::TEXT), 1, 6));
        
        -- Check if code exists
        SELECT EXISTS(SELECT 1 FROM certificates WHERE certificate_code = new_code) INTO code_exists;
        
        -- Exit loop if unique
        EXIT WHEN NOT code_exists;
    END LOOP;
    
    RETURN new_code;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE exams IS 'Exams and tests for courses';
COMMENT ON TABLE exam_questions IS 'Questions for exams';
COMMENT ON TABLE exam_attempts IS 'Student attempts at exams';
COMMENT ON TABLE exam_answers IS 'Student answers to exam questions';
COMMENT ON TABLE certificates IS 'Certificates issued to students';
