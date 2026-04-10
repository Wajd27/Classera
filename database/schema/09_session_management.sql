-- ============================================================================
-- Classera Educational Platform - Session Management Tables
-- Description: Support for virtual (Zoom/online) and physical classroom sessions
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE session_type_enum AS ENUM (
    'physical',           -- In-person classroom
    'virtual',            -- Online via Zoom/Teams/etc
    'hybrid'              -- Both physical and virtual
);

CREATE TYPE session_status_enum AS ENUM (
    'scheduled',
    'in_progress',
    'completed',
    'cancelled',
    'postponed'
);

CREATE TYPE requirement_type_enum AS ENUM (
    'equipment',          -- Hardware needed (laptop, headphones)
    'software',           -- Software to install (Zoom, specific apps)
    'material',           -- Physical materials (books, supplies)
    'prerequisite',       -- Knowledge/skills prerequisite
    'document'            -- Documents to bring
);

-- ============================================================================
-- COURSE SESSIONS TABLE
-- ============================================================================

CREATE TABLE course_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Session Information
    session_number INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    topics TEXT[], -- Topics covered in this session
    
    -- Session Type
    session_type session_type_enum NOT NULL DEFAULT 'physical',
    
    -- Physical Location (for physical/hybrid)
    location_name VARCHAR(255), -- e.g., "Room 101", "Main Building"
    location_address TEXT,
    building VARCHAR(100),
    room_number VARCHAR(50),
    floor VARCHAR(20),
    capacity INTEGER,
    
    -- Virtual Details (for virtual/hybrid)
    meeting_url TEXT, -- Zoom/Teams/Google Meet link
    meeting_id VARCHAR(100),
    meeting_password VARCHAR(100),
    meeting_platform VARCHAR(50), -- 'zoom', 'teams', 'google_meet', 'custom'
    dial_in_numbers TEXT[], -- Phone numbers for dial-in
    
    -- Recording
    recording_enabled BOOLEAN DEFAULT false,
    recording_url TEXT,
    recording_password VARCHAR(100),
    
    -- Schedule
    scheduled_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_minutes INTEGER,
    timezone VARCHAR(50) DEFAULT 'UTC',
    
    -- Instructor
    instructor_id UUID REFERENCES teachers(id),
    co_instructors UUID[], -- Array of teacher IDs
    guest_speakers JSONB, -- Array of guest speaker info
    
    -- Materials
    materials_urls TEXT[], -- Links to slides, handouts, etc.
    homework_assignment_id UUID REFERENCES assignments(id),
    
    -- Attendance
    attendance_required BOOLEAN DEFAULT true,
    attendance_tracking_method VARCHAR(50), -- 'manual', 'qr_code', 'biometric', 'zoom_report'
    late_arrival_threshold_minutes INTEGER DEFAULT 15,
    
    -- Break Times
    break_times JSONB, -- [{start: "10:00", end: "10:15", description: "Coffee break"}]
    
    -- Status
    status session_status_enum DEFAULT 'scheduled',
    is_mandatory BOOLEAN DEFAULT true,
    is_recorded BOOLEAN DEFAULT false,
    
    -- Notifications
    reminder_sent BOOLEAN DEFAULT false,
    reminder_sent_at TIMESTAMP WITH TIME ZONE,
    
    -- Cancellation
    cancelled_reason TEXT,
    cancelled_by UUID REFERENCES users(id),
    cancelled_at TIMESTAMP WITH TIME ZONE,
    
    -- Postponement
    original_date DATE,
    original_start_time TIME,
    postponed_reason TEXT,
    
    -- Statistics
    attendees_count INTEGER DEFAULT 0,
    absentees_count INTEGER DEFAULT 0,
    late_count INTEGER DEFAULT 0,
    
    -- Notes
    instructor_notes TEXT, -- Private notes for instructor
    public_notes TEXT, -- Notes visible to students
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    
    -- Constraints
    UNIQUE(course_id, session_number),
    CHECK (end_time > start_time),
    CHECK (capacity IS NULL OR capacity > 0)
);

-- Indexes
CREATE INDEX idx_sessions_course ON course_sessions(course_id, scheduled_date);
CREATE INDEX idx_sessions_date ON course_sessions(scheduled_date, start_time);
CREATE INDEX idx_sessions_type ON course_sessions(session_type);
CREATE INDEX idx_sessions_status ON course_sessions(status);
CREATE INDEX idx_sessions_instructor ON course_sessions(instructor_id);
CREATE INDEX idx_sessions_institute ON course_sessions(institute_id);

-- ============================================================================
-- SESSION REQUIREMENTS TABLE
-- ============================================================================

CREATE TABLE session_requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Related To
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    session_id UUID REFERENCES course_sessions(id) ON DELETE CASCADE,
    
    -- Requirement Details
    requirement_type requirement_type_enum NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Priority
    is_mandatory BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 5, -- 1-10
    
    -- Details
    quantity INTEGER, -- Number needed
    specifications JSONB, -- Detailed specs
    
    -- Links
    purchase_url TEXT, -- Where to buy/download
    instructions_url TEXT, -- Setup instructions
    
    -- Alternatives
    alternatives TEXT[], -- Alternative options
    
    -- For Software
    software_name VARCHAR(100),
    software_version VARCHAR(50),
    download_url TEXT,
    installation_guide_url TEXT,
    license_required BOOLEAN,
    supported_platforms TEXT[], -- ['windows', 'mac', 'linux', 'ios', 'android']
    
    -- For Equipment
    equipment_name VARCHAR(100),
    model_specifications TEXT,
    rental_available BOOLEAN DEFAULT false,
    rental_cost DECIMAL(10, 2),
    
    -- For Materials
    material_name VARCHAR(100),
    where_to_obtain TEXT,
    estimated_cost DECIMAL(10, 2),
    currency VARCHAR(3) DEFAULT 'USD',
    
    -- Deadlines
    required_by_date DATE,
    reminder_date DATE,
    
    -- Verification
    verification_required BOOLEAN DEFAULT false,
    verification_method VARCHAR(100), -- 'screenshot', 'certificate', 'photo', 'demo'
    
    -- Help
    support_contact_name VARCHAR(100),
    support_contact_email VARCHAR(255),
    support_contact_phone VARCHAR(50),
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id)
);

-- Indexes
CREATE INDEX idx_requirements_course ON session_requirements(course_id);
CREATE INDEX idx_requirements_session ON session_requirements(session_id);
CREATE INDEX idx_requirements_type ON session_requirements(requirement_type);
CREATE INDEX idx_requirements_mandatory ON session_requirements(is_mandatory);

-- ============================================================================
-- STUDENT SESSION PREPARATIONS TABLE
-- ============================================================================

CREATE TABLE student_session_preparations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    requirement_id UUID NOT NULL REFERENCES session_requirements(id) ON DELETE CASCADE,
    session_id UUID REFERENCES course_sessions(id) ON DELETE CASCADE,
    
    -- Status
    is_completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    -- Verification
    verification_submitted BOOLEAN DEFAULT false,
    verification_file_urls TEXT[],
    verification_notes TEXT,
    verification_approved BOOLEAN,
    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMP WITH TIME ZONE,
    
    -- Issues
    has_issues BOOLEAN DEFAULT false,
    issue_description TEXT,
    help_requested BOOLEAN DEFAULT false,
    help_provided BOOLEAN DEFAULT false,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(student_id, requirement_id)
);

-- Indexes
CREATE INDEX idx_prep_student ON student_session_preparations(student_id);
CREATE INDEX idx_prep_requirement ON student_session_preparations(requirement_id);
CREATE INDEX idx_prep_session ON student_session_preparations(session_id);
CREATE INDEX idx_prep_incomplete ON student_session_preparations(student_id, is_completed) 
    WHERE is_completed = false;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_sessions_updated_at
    BEFORE UPDATE ON course_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_requirements_updated_at
    BEFORE UPDATE ON session_requirements
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_preparations_updated_at
    BEFORE UPDATE ON student_session_preparations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to calculate session duration
CREATE OR REPLACE FUNCTION calculate_session_duration()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.start_time IS NOT NULL AND NEW.end_time IS NOT NULL THEN
        NEW.duration_minutes := EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time))::INTEGER / 60;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_session_duration
    BEFORE INSERT OR UPDATE ON course_sessions
    FOR EACH ROW
    WHEN (NEW.start_time IS NOT NULL AND NEW.end_time IS NOT NULL)
    EXECUTE FUNCTION calculate_session_duration();

-- Function to check student preparation status
CREATE OR REPLACE FUNCTION check_student_preparation_status(
    p_student_id UUID,
    p_session_id UUID
)
RETURNS JSONB AS $$
DECLARE
    result JSONB;
    total_requirements INTEGER;
    completed_requirements INTEGER;
    mandatory_incomplete INTEGER;
BEGIN
    -- Count requirements
    SELECT COUNT(*) INTO total_requirements
    FROM session_requirements
    WHERE session_id = p_session_id AND is_active = true;
    
    -- Count completed
    SELECT COUNT(*) INTO completed_requirements
    FROM student_session_preparations ssp
    JOIN session_requirements sr ON sr.id = ssp.requirement_id
    WHERE ssp.student_id = p_student_id 
    AND sr.session_id = p_session_id
    AND ssp.is_completed = true;
    
    -- Count incomplete mandatory
    SELECT COUNT(*) INTO mandatory_incomplete
    FROM session_requirements sr
    LEFT JOIN student_session_preparations ssp 
        ON sr.id = ssp.requirement_id AND ssp.student_id = p_student_id
    WHERE sr.session_id = p_session_id 
    AND sr.is_mandatory = true
    AND sr.is_active = true
    AND (ssp.is_completed IS NULL OR ssp.is_completed = false);
    
    result := jsonb_build_object(
        'total_requirements', total_requirements,
        'completed_requirements', completed_requirements,
        'completion_percentage', 
            CASE WHEN total_requirements > 0 
            THEN (completed_requirements::FLOAT / total_requirements * 100)::INTEGER 
            ELSE 100 END,
        'mandatory_incomplete', mandatory_incomplete,
        'is_ready', (mandatory_incomplete = 0)
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE course_sessions IS 'Individual class sessions for courses (virtual or physical)';
COMMENT ON TABLE session_requirements IS 'Requirements students must meet for sessions (equipment, software, materials)';
COMMENT ON TABLE student_session_preparations IS 'Tracking student preparation and requirement completion';

COMMENT ON COLUMN course_sessions.session_type IS 'Type of session: physical classroom, virtual (Zoom), or hybrid';
COMMENT ON COLUMN course_sessions.meeting_url IS 'Virtual meeting link (Zoom, Teams, Google Meet, etc.)';
COMMENT ON COLUMN course_sessions.location_name IS 'Physical location name for in-person sessions';
COMMENT ON COLUMN session_requirements.requirement_type IS 'Type: equipment, software, material, prerequisite, or document';
COMMENT ON COLUMN session_requirements.is_mandatory IS 'Whether this requirement is mandatory or optional';
