-- ============================================================================
-- Classera Educational Platform - Educational Content Tables
-- Description: Courses, enrollments, materials, and assignments
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE course_type_enum AS ENUM (
    'regular',
    'intensive',
    'workshop',
    'seminar',
    'bootcamp'
);

CREATE TYPE course_status_enum AS ENUM (
    'draft',
    'published',
    'in_progress',
    'completed',
    'archived',
    'cancelled'
);

CREATE TYPE enrollment_status_enum AS ENUM (
    'enrolled',
    'in_progress',
    'completed',
    'dropped',
    'failed',
    'suspended'
);

CREATE TYPE payment_status_enum AS ENUM (
    'pending',
    'partial',
    'paid',
    'refunded',
    'waived'
);

CREATE TYPE material_type_enum AS ENUM (
    'video',
    'pdf',
    'slides',
    'document',
    'audio',
    'link',
    'other'
);

CREATE TYPE submission_status_enum AS ENUM (
    'not_submitted',
    'submitted',
    'late',
    'graded',
    'returned'
);

-- ============================================================================
-- COURSES TABLE
-- ============================================================================

CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Course Information
    title VARCHAR(255) NOT NULL,
    code VARCHAR(50), -- Course code like CS101
    description TEXT,
    objectives TEXT[],
    prerequisites TEXT[],
    
    -- Course Type
    course_type course_type_enum DEFAULT 'regular',
    category VARCHAR(100),
    tags TEXT[],
    
    -- Instructor
    teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
    co_teachers UUID[], -- Array of teacher IDs
    
    -- Schedule
    start_date DATE,
    end_date DATE,
    duration_weeks INTEGER,
    schedule_json JSONB, -- Weekly schedule, class times, etc.
    
    -- Capacity
    min_students INTEGER DEFAULT 5,
    max_students INTEGER DEFAULT 30,
    current_enrollment INTEGER DEFAULT 0,
    
    -- Pricing
    price DECIMAL(10, 2) DEFAULT 0.00,
    currency VARCHAR(3) DEFAULT 'USD',
    is_free BOOLEAN DEFAULT false,
    
    -- Course Materials
    syllabus_url TEXT,
    thumbnail_url TEXT,
    cover_image_url TEXT,
    
    -- Settings
    allow_late_enrollment BOOLEAN DEFAULT true,
    late_enrollment_cutoff_days INTEGER DEFAULT 7,
    certificate_on_completion BOOLEAN DEFAULT true,
    passing_grade DECIMAL(5, 2) DEFAULT 50.00,
    
    -- Status
    status course_status_enum DEFAULT 'draft',
    is_featured BOOLEAN DEFAULT false,
    is_visible BOOLEAN DEFAULT true,
    
    -- Metadata
    view_count INTEGER DEFAULT 0,
    enrollment_count INTEGER DEFAULT 0,
    completion_rate DECIMAL(5, 2) DEFAULT 0.00,
    average_rating DECIMAL(3, 2) DEFAULT 0.00,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP WITH TIME ZONE,
    created_by UUID REFERENCES users(id)
);

-- Indexes for courses
CREATE INDEX idx_courses_institute ON courses(institute_id);
CREATE INDEX idx_courses_teacher ON courses(teacher_id);
CREATE INDEX idx_courses_status ON courses(status);
CREATE INDEX idx_courses_type ON courses(course_type);
CREATE INDEX idx_courses_dates ON courses(start_date, end_date);
CREATE INDEX idx_courses_featured ON courses(is_featured);

-- ============================================================================
-- COURSE ENROLLMENTS TABLE
-- ============================================================================

CREATE TABLE course_enrollments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    
    -- Enrollment
    enrollment_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    enrollment_status enrollment_status_enum DEFAULT 'enrolled',
    
    -- Progress
    progress_percentage DECIMAL(5, 2) DEFAULT 0.00,
    last_accessed TIMESTAMP WITH TIME ZONE,
    completion_date TIMESTAMP WITH TIME ZONE,
    
    -- Grading
    current_grade DECIMAL(5, 2),
    final_grade DECIMAL(5, 2),
    letter_grade VARCHAR(2), -- A, B+, C, etc.
    passed BOOLEAN,
    
    -- Attendance
    attendance_percentage DECIMAL(5, 2),
    total_classes INTEGER DEFAULT 0,
    classes_attended INTEGER DEFAULT 0,
    
    -- Payment
    payment_status payment_status_enum DEFAULT 'pending',
    amount_paid DECIMAL(10, 2) DEFAULT 0.00,
    amount_due DECIMAL(10, 2),
    
    -- Feedback
    student_feedback TEXT,
    student_rating DECIMAL(3, 2),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    dropped_at TIMESTAMP WITH TIME ZONE,
    
    -- Unique enrollment
    UNIQUE(student_id, course_id)
);

-- Indexes for enrollments
CREATE INDEX idx_enrollments_student ON course_enrollments(student_id);
CREATE INDEX idx_enrollments_course ON course_enrollments(course_id);
CREATE INDEX idx_enrollments_status ON course_enrollments(enrollment_status);
CREATE INDEX idx_enrollments_payment ON course_enrollments(payment_status);

-- ============================================================================
-- COURSE MATERIALS TABLE
-- ============================================================================

CREATE TABLE course_materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    
    -- Material Information
    title VARCHAR(255) NOT NULL,
    description TEXT,
    material_type material_type_enum NOT NULL,
    
    -- File Information
    file_url TEXT NOT NULL,
    file_name VARCHAR(255),
    file_size_bytes BIGINT,
    mime_type VARCHAR(100),
    
    -- Organization
    module_name VARCHAR(255),
    lesson_number INTEGER,
    order_index INTEGER DEFAULT 0,
    
    -- Access Control
    is_downloadable BOOLEAN DEFAULT true,
    is_preview BOOLEAN DEFAULT false, -- Available before enrollment
    requires_completion_of UUID REFERENCES course_materials(id), -- Prerequisites
    
    -- Metadata
    duration_minutes INTEGER, -- For videos/audio
    page_count INTEGER, -- For PDFs
    download_count INTEGER DEFAULT 0,
    view_count INTEGER DEFAULT 0,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    uploaded_by UUID REFERENCES users(id)
);

-- Indexes for materials
CREATE INDEX idx_materials_course ON course_materials(course_id);
CREATE INDEX idx_materials_type ON course_materials(material_type);
CREATE INDEX idx_materials_module ON course_materials(module_name);
CREATE INDEX idx_materials_order ON course_materials(order_index);

-- ============================================================================
-- MATERIAL ACCESS TRACKING TABLE
-- ============================================================================

CREATE TABLE material_access_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    material_id UUID NOT NULL REFERENCES course_materials(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    
    -- Access details
    action VARCHAR(50) NOT NULL, -- view, download, complete
    duration_seconds INTEGER, -- Time spent viewing
    completed BOOLEAN DEFAULT false,
    
    -- Timestamps
    accessed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for access logs
CREATE INDEX idx_material_access_material ON material_access_logs(material_id);
CREATE INDEX idx_material_access_student ON material_access_logs(student_id);
CREATE INDEX idx_material_access_date ON material_access_logs(accessed_at);

-- ============================================================================
-- ASSIGNMENTS TABLE
-- ============================================================================

CREATE TABLE assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    
    -- Assignment Information
    title VARCHAR(255) NOT NULL,
    description TEXT,
    instructions TEXT,
    
    -- Files
    attachment_urls TEXT[],
    
    -- Grading
    max_score DECIMAL(5, 2) NOT NULL DEFAULT 100.00,
    weight DECIMAL(5, 2) DEFAULT 1.00, -- Weight in final grade
    
    -- Deadlines
    assigned_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    due_date TIMESTAMP WITH TIME ZONE NOT NULL,
    late_submission_allowed BOOLEAN DEFAULT true,
    late_penalty_percentage DECIMAL(5, 2) DEFAULT 10.00,
    
    -- Settings
    allow_resubmission BOOLEAN DEFAULT false,
    max_submissions INTEGER DEFAULT 1,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id)
);

-- Indexes for assignments
CREATE INDEX idx_assignments_course ON assignments(course_id);
CREATE INDEX idx_assignments_due ON assignments(due_date);
CREATE INDEX idx_assignments_active ON assignments(is_active);

-- ============================================================================
-- ASSIGNMENT SUBMISSIONS TABLE
-- ============================================================================

CREATE TABLE assignment_submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    
    -- Submission
    submission_text TEXT,
    submission_file_urls TEXT[],
    submission_number INTEGER DEFAULT 1, -- For resubmissions
    
    -- Status
    status submission_status_enum DEFAULT 'submitted',
    is_late BOOLEAN DEFAULT false,
    
    -- Grading
    score DECIMAL(5, 2),
    feedback TEXT,
    graded_by UUID REFERENCES teachers(id),
    graded_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for submissions
CREATE INDEX idx_submissions_assignment ON assignment_submissions(assignment_id);
CREATE INDEX idx_submissions_student ON assignment_submissions(student_id);
CREATE INDEX idx_submissions_status ON assignment_submissions(status);
CREATE INDEX idx_submissions_date ON assignment_submissions(submitted_at);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_courses_updated_at
    BEFORE UPDATE ON courses
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_enrollments_updated_at
    BEFORE UPDATE ON course_enrollments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_materials_updated_at
    BEFORE UPDATE ON course_materials
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assignments_updated_at
    BEFORE UPDATE ON assignments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_submissions_updated_at
    BEFORE UPDATE ON assignment_submissions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- FUNCTIONS FOR ENROLLMENT COUNT
-- ============================================================================

-- Function to update course enrollment count
CREATE OR REPLACE FUNCTION update_course_enrollment_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE courses 
        SET current_enrollment = current_enrollment + 1 
        WHERE id = NEW.course_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE courses 
        SET current_enrollment = current_enrollment - 1 
        WHERE id = OLD.course_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger for enrollment count
CREATE TRIGGER update_enrollment_count_trigger
    AFTER INSERT OR DELETE ON course_enrollments
    FOR EACH ROW
    EXECUTE FUNCTION update_course_enrollment_count();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE courses IS 'Educational courses offered by institutes';
COMMENT ON TABLE course_enrollments IS 'Student enrollments in courses';
COMMENT ON TABLE course_materials IS 'Learning materials and resources for courses';
COMMENT ON TABLE material_access_logs IS 'Tracking student access to course materials';
COMMENT ON TABLE assignments IS 'Homework and assignments for courses';
COMMENT ON TABLE assignment_submissions IS 'Student submissions for assignments';
