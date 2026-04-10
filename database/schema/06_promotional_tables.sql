-- ============================================================================
-- Classera Educational Platform - Promotional & Resource Tables
-- Description: Promotional pages, resource library, and marketing features
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE resource_access_level_enum AS ENUM (
    'public',
    'teachers_only',
    'enrolled_students',
    'institute_members',
    'private'
);

CREATE TYPE resource_type_enum AS ENUM (
    'video',
    'pdf',
    'document',
    'ebook',
    'template',
    'tool',
    'link',
    'other'
);

-- ============================================================================
-- RESOURCE LIBRARY TABLE
-- ============================================================================

CREATE TABLE resource_library (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Resource Information
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    tags TEXT[],
    
    -- Resource Type
    resource_type resource_type_enum NOT NULL,
    
    -- File Information
    file_url TEXT NOT NULL,
    file_name VARCHAR(255),
    file_size_bytes BIGINT,
    mime_type VARCHAR(100),
    thumbnail_url TEXT,
    
    -- Access Control
    access_level resource_access_level_enum DEFAULT 'institute_members',
    requires_authentication BOOLEAN DEFAULT true,
    
    -- Usage Tracking
    download_count INTEGER DEFAULT 0,
    view_count INTEGER DEFAULT 0,
    
    -- Organization
    folder_path VARCHAR(500), -- e.g., /Marketing/Templates
    is_featured BOOLEAN DEFAULT false,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    uploaded_by UUID REFERENCES users(id)
);

-- Indexes for resource library
CREATE INDEX idx_resources_institute ON resource_library(institute_id);
CREATE INDEX idx_resources_type ON resource_library(resource_type);
CREATE INDEX idx_resources_category ON resource_library(category);
CREATE INDEX idx_resources_access ON resource_library(access_level);
CREATE INDEX idx_resources_featured ON resource_library(is_featured);

-- ============================================================================
-- PROMOTIONAL PAGES TABLE
-- ============================================================================

CREATE TABLE promotional_pages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Page Information
    slug VARCHAR(150) UNIQUE NOT NULL,
    page_title VARCHAR(255) NOT NULL,
    meta_description TEXT,
    meta_keywords TEXT[],
    
    -- Hero Section
    hero_title VARCHAR(255),
    hero_subtitle TEXT,
    hero_image_url TEXT,
    hero_video_url TEXT,
    call_to_action_text VARCHAR(100),
    call_to_action_url TEXT,
    
    -- Content
    about_section_html TEXT,
    features_json JSONB, -- Array of features
    testimonials_json JSONB, -- Array of testimonials
    
    -- Customization
    custom_css TEXT,
    custom_js TEXT,
    theme_config JSONB,
    
    -- SEO
    og_image_url TEXT, -- Open Graph image
    og_title VARCHAR(255),
    og_description TEXT,
    
    -- Settings
    show_courses BOOLEAN DEFAULT true,
    show_teachers BOOLEAN DEFAULT true,
    show_testimonials BOOLEAN DEFAULT true,
    show_contact_form BOOLEAN DEFAULT true,
    
    -- Analytics
    page_views INTEGER DEFAULT 0,
    unique_visits INTEGER DEFAULT 0,
    conversion_rate DECIMAL(5, 2) DEFAULT 0.00,
    
    -- Status
    is_published BOOLEAN DEFAULT false,
    is_default BOOLEAN DEFAULT false, -- Default landing page for institute
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP WITH TIME ZONE,
    created_by UUID REFERENCES users(id)
);

-- Indexes for promotional pages
CREATE INDEX idx_promotional_pages_institute ON promotional_pages(institute_id);
CREATE INDEX idx_promotional_pages_slug ON promotional_pages(slug);
CREATE INDEX idx_promotional_pages_published ON promotional_pages(is_published);

-- ============================================================================
-- PROMOTIONAL COURSES TABLE (Featured courses on promo pages)
-- ============================================================================

CREATE TABLE promotional_courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    promotional_page_id UUID NOT NULL REFERENCES promotional_pages(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    
    -- Display Configuration
    highlight_text TEXT,
    custom_description TEXT,
    display_order INTEGER DEFAULT 0,
    
    -- Visibility
    is_featured BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    added_by UUID REFERENCES users(id),
    
    -- Unique course per page
    UNIQUE(promotional_page_id, course_id)
);

-- Indexes for promotional courses
CREATE INDEX idx_promo_courses_page ON promotional_courses(promotional_page_id);
CREATE INDEX idx_promo_courses_course ON promotional_courses(course_id);
CREATE INDEX idx_promo_courses_featured ON promotional_courses(is_featured);

-- ============================================================================
-- BLOG POSTS TABLE (for institute news/updates)
-- ============================================================================

CREATE TABLE blog_posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Post Information
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(200) NOT NULL,
    excerpt TEXT,
    content TEXT NOT NULL,
    
    -- Media
    featured_image_url TEXT,
    
    -- Organization
    category VARCHAR(100),
    tags TEXT[],
    
    -- SEO
    meta_description TEXT,
    meta_keywords TEXT[],
    
    -- Author
    author_id UUID REFERENCES users(id),
    author_name VARCHAR(255),
    
    -- Engagement
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    comment_count INTEGER DEFAULT 0,
    
    -- Status
    status VARCHAR(20) DEFAULT 'draft', -- draft, published, archived
    is_featured BOOLEAN DEFAULT false,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP WITH TIME ZONE,
    
    -- Unique slug per institute
    UNIQUE(institute_id, slug)
);

-- Indexes for blog posts
CREATE INDEX idx_blog_posts_institute ON blog_posts(institute_id);
CREATE INDEX idx_blog_posts_slug ON blog_posts(slug);
CREATE INDEX idx_blog_posts_status ON blog_posts(status);
CREATE INDEX idx_blog_posts_author ON blog_posts(author_id);
CREATE INDEX idx_blog_posts_published ON blog_posts(published_at);

-- ============================================================================
-- TESTIMONIALS TABLE
-- ============================================================================

CREATE TABLE testimonials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Testimonial Information
    student_id UUID REFERENCES students(id) ON DELETE SET NULL,
    author_name VARCHAR(255) NOT NULL,
    author_title VARCHAR(255), -- e.g., "Software Engineer", "Student"
    author_photo_url TEXT,
    
    -- Content
    content TEXT NOT NULL,
    rating DECIMAL(3, 2), -- 1.00 to 5.00
    
    -- Course Relation
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    
    -- Status
    is_approved BOOLEAN DEFAULT false,
    is_featured BOOLEAN DEFAULT false,
    is_visible BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    approved_by UUID REFERENCES users(id)
);

-- Indexes for testimonials
CREATE INDEX idx_testimonials_institute ON testimonials(institute_id);
CREATE INDEX idx_testimonials_student ON testimonials(student_id);
CREATE INDEX idx_testimonials_course ON testimonials(course_id);
CREATE INDEX idx_testimonials_approved ON testimonials(is_approved);
CREATE INDEX idx_testimonials_featured ON testimonials(is_featured);

-- ============================================================================
-- CONTACT SUBMISSIONS TABLE (from promo pages)
-- ============================================================================

CREATE TABLE contact_submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    promotional_page_id UUID REFERENCES promotional_pages(id) ON DELETE SET NULL,
    
    -- Contact Information
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    
    -- Message
    subject VARCHAR(255),
    message TEXT NOT NULL,
    
    -- Source
    form_data JSONB, -- Additional form fields
    utm_source VARCHAR(100),
    utm_medium VARCHAR(100),
    utm_campaign VARCHAR(100),
    referrer_url TEXT,
    
    -- Status
    status VARCHAR(20) DEFAULT 'new', -- new, contacted, converted, closed
    is_read BOOLEAN DEFAULT false,
    
    -- Follow-up
    assigned_to UUID REFERENCES users(id),
    notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for contact submissions
CREATE INDEX idx_contact_submissions_institute ON contact_submissions(institute_id);
CREATE INDEX idx_contact_submissions_page ON contact_submissions(promotional_page_id);
CREATE INDEX idx_contact_submissions_status ON contact_submissions(status);
CREATE INDEX idx_contact_submissions_email ON contact_submissions(email);
CREATE INDEX idx_contact_submissions_created ON contact_submissions(created_at);

-- ============================================================================
-- NEWSLETTER SUBSCRIBERS TABLE
-- ============================================================================

CREATE TABLE newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Subscriber Information
    email VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    
    -- Preferences
    interests TEXT[],
    
    -- Status
    is_subscribed BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    verification_token VARCHAR(255),
    
    -- Source
    source VARCHAR(100), -- promotional_page, course_page, etc.
    
    -- Timestamps
    subscribed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    unsubscribed_at TIMESTAMP WITH TIME ZONE,
    verified_at TIMESTAMP WITH TIME ZONE,
    
    -- Unique email per institute
    UNIQUE(institute_id, email)
);

-- Indexes for newsletter subscribers
CREATE INDEX idx_newsletter_institute ON newsletter_subscribers(institute_id);
CREATE INDEX idx_newsletter_email ON newsletter_subscribers(email);
CREATE INDEX idx_newsletter_subscribed ON newsletter_subscribers(is_subscribed);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_resources_updated_at
    BEFORE UPDATE ON resource_library
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_promo_pages_updated_at
    BEFORE UPDATE ON promotional_pages
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_blog_posts_updated_at
    BEFORE UPDATE ON blog_posts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_testimonials_updated_at
    BEFORE UPDATE ON testimonials
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contact_submissions_updated_at
    BEFORE UPDATE ON contact_submissions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE resource_library IS 'Shared resource library for institute members';
COMMENT ON TABLE promotional_pages IS 'Promotional landing pages for institutes';
COMMENT ON TABLE promotional_courses IS 'Featured courses on promotional pages';
COMMENT ON TABLE blog_posts IS 'Blog posts and news for institutes';
COMMENT ON TABLE testimonials IS 'Student testimonials and reviews';
COMMENT ON TABLE contact_submissions IS 'Contact form submissions from promotional pages';
COMMENT ON TABLE newsletter_subscribers IS 'Newsletter subscription management';
