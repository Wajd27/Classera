-- ============================================================================
-- Classera Educational Platform - User Tables
-- Description: User management tables for managers, teachers, and students
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE registration_source_enum AS ENUM (
    'self_registration',
    'form_submission',
    'institute_added',
    'imported'
);

CREATE TYPE registration_status_enum AS ENUM (
    'pending',
    'approved',
    'rejected',
    'active',
    'suspended'
);

CREATE TYPE employment_status_enum AS ENUM (
    'active',
    'on_leave',
    'terminated',
    'contract_ended'
);

CREATE TYPE gender_enum AS ENUM (
    'male',
    'female',
    'other',
    'prefer_not_to_say'
);

-- ============================================================================
-- USERS TABLE (Universal user table)
-- ============================================================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Authentication
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email_verified BOOLEAN DEFAULT false,
    email_verification_token VARCHAR(255),
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP WITH TIME ZONE,
    
    -- Personal Information
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    avatar_url TEXT,
    date_of_birth DATE,
    gender gender_enum,
    
    -- User Type
    user_type user_type_enum NOT NULL,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_blocked BOOLEAN DEFAULT false,
    
    -- Activity
    last_login TIMESTAMP WITH TIME ZONE,
    last_activity TIMESTAMP WITH TIME ZONE,
    
    -- Preferences
    preferences JSONB DEFAULT '{}',
    notification_settings JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_type ON users(user_type);
CREATE INDEX idx_users_active ON users(is_active);
CREATE INDEX idx_users_created ON users(created_at);

-- ============================================================================
-- INSTITUTE MANAGERS TABLE
-- ============================================================================

CREATE TABLE institute_managers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Role & Permissions
    role VARCHAR(50) DEFAULT 'manager', -- manager, admin, owner
    permissions JSONB DEFAULT '{}', -- Custom permissions
    
    -- Status
    is_primary BOOLEAN DEFAULT false, -- Primary manager for the institute
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    assigned_by UUID REFERENCES users(id),
    removed_at TIMESTAMP WITH TIME ZONE,
    removed_by UUID REFERENCES users(id),
    
    -- User type validation handled by application logic
    
    -- Unique combination
    UNIQUE(user_id, institute_id)
);

-- Indexes for managers
CREATE INDEX idx_managers_user ON institute_managers(user_id);
CREATE INDEX idx_managers_institute ON institute_managers(institute_id);
CREATE INDEX idx_managers_active ON institute_managers(is_active);

-- ============================================================================
-- TEACHERS TABLE
-- ============================================================================

CREATE TABLE teachers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Professional Information
    employee_id VARCHAR(50), -- Internal employee ID
    specialization VARCHAR(255),
    qualifications TEXT,
    bio TEXT,
    experience_years INTEGER,
    
    -- Employment
    hire_date DATE NOT NULL,
    employment_status employment_status_enum DEFAULT 'active',
    employment_type VARCHAR(50) DEFAULT 'full_time', -- full_time, part_time, contract
    
    -- Compensation
    salary_amount DECIMAL(10, 2),
    salary_currency VARCHAR(3) DEFAULT 'USD',
    payment_frequency VARCHAR(20) DEFAULT 'monthly',
    
    -- Contact (work-related)
    office_location VARCHAR(255),
    office_phone VARCHAR(50),
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(50),
    
    -- Performance
    rating DECIMAL(3, 2) DEFAULT 0.00, -- Average rating
    total_courses_taught INTEGER DEFAULT 0,
    total_students_taught INTEGER DEFAULT 0,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- User type validation handled by application logic
    
    -- Unique combination
    UNIQUE(user_id, institute_id)
);

-- Indexes for teachers
CREATE INDEX idx_teachers_user ON teachers(user_id);
CREATE INDEX idx_teachers_institute ON teachers(institute_id);
CREATE INDEX idx_teachers_status ON teachers(employment_status);
CREATE INDEX idx_teachers_active ON teachers(is_active);

-- ============================================================================
-- STUDENTS TABLE
-- ============================================================================

CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Student Information
    student_id VARCHAR(50), -- Internal student ID
    national_id VARCHAR(50),
    
    -- Education
    education_level VARCHAR(100),
    previous_institution VARCHAR(255),
    
    -- Registration
    registration_source registration_source_enum DEFAULT 'self_registration',
    registration_status registration_status_enum DEFAULT 'pending',
    registration_form_data JSONB, -- Data from registration form
    
    -- Enrollment
    enrollment_date DATE,
    graduation_date DATE,
    
    -- Guardian Information (for minors)
    guardian_name VARCHAR(255),
    guardian_phone VARCHAR(50),
    guardian_email VARCHAR(255),
    guardian_relationship VARCHAR(50),
    
    -- Address
    address TEXT,
    city VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100),
    
    -- Academic Performance
    gpa DECIMAL(3, 2),
    total_courses_completed INTEGER DEFAULT 0,
    total_courses_enrolled INTEGER DEFAULT 0,
    certificates_earned INTEGER DEFAULT 0,
    
    -- Financial
    total_fees_paid DECIMAL(10, 2) DEFAULT 0.00,
    total_fees_pending DECIMAL(10, 2) DEFAULT 0.00,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID REFERENCES users(id),
    
    -- User type validation handled by application logic
    
    -- Unique combination
    UNIQUE(user_id, institute_id)
);

-- Indexes for students
CREATE INDEX idx_students_user ON students(user_id);
CREATE INDEX idx_students_institute ON students(institute_id);
CREATE INDEX idx_students_status ON students(registration_status);
CREATE INDEX idx_students_source ON students(registration_source);
CREATE INDEX idx_students_active ON students(is_active);
CREATE INDEX idx_students_enrollment ON students(enrollment_date);

-- ============================================================================
-- STUDENT REGISTRATION FORMS TABLE
-- ============================================================================

CREATE TABLE student_registration_forms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Applicant Information (before user creation)
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    
    -- Form Data
    form_data JSONB NOT NULL, -- All form fields
    documents_urls TEXT[], -- Array of document URLs
    
    -- Status
    status registration_status_enum DEFAULT 'pending',
    
    -- Processing
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,
    
    -- Result
    student_id UUID REFERENCES students(id), -- Link to created student record
    
    -- Timestamps
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for registration forms
CREATE INDEX idx_registration_forms_institute ON student_registration_forms(institute_id);
CREATE INDEX idx_registration_forms_status ON student_registration_forms(status);
CREATE INDEX idx_registration_forms_email ON student_registration_forms(email);
CREATE INDEX idx_registration_forms_submitted ON student_registration_forms(submitted_at);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teachers_updated_at
    BEFORE UPDATE ON teachers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_students_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_registration_forms_updated_at
    BEFORE UPDATE ON student_registration_forms
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE users IS 'Universal user table for all user types';
COMMENT ON TABLE institute_managers IS 'Managers assigned to institutes with permissions';
COMMENT ON TABLE teachers IS 'Teacher profiles and employment information';
COMMENT ON TABLE students IS 'Student profiles and academic information';
COMMENT ON TABLE student_registration_forms IS 'Student registration form submissions';
