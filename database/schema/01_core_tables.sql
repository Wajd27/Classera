-- ============================================================================
-- Classera Educational Platform - Core Tables
-- Description: Core system tables including super admins, institutes, and subscriptions
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable Row Level Security globally
ALTER DATABASE classera SET row_security = on;

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE user_type_enum AS ENUM (
    'super_admin',
    'institute_manager',
    'teacher',
    'student'
);

CREATE TYPE subscription_status_enum AS ENUM (
    'trial',
    'active',
    'expired',
    'suspended',
    'cancelled'
);

CREATE TYPE subscription_plan_enum AS ENUM (
    'basic',
    'standard',
    'premium',
    'enterprise'
);

-- ============================================================================
-- SUPER ADMINS TABLE
-- ============================================================================

CREATE TABLE super_admins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    created_by UUID REFERENCES super_admins(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for super admin lookup
CREATE INDEX idx_super_admins_email ON super_admins(email);
CREATE INDEX idx_super_admins_active ON super_admins(is_active);

-- ============================================================================
-- INSTITUTES TABLE
-- ============================================================================

CREATE TABLE institutes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    
    -- Subscription info
    subscription_status subscription_status_enum DEFAULT 'trial',
    subscription_plan subscription_plan_enum DEFAULT 'basic',
    subscription_start_date TIMESTAMP WITH TIME ZONE,
    subscription_expiry_date TIMESTAMP WITH TIME ZONE,
    
    -- Branding & Configuration
    logo_url TEXT,
    primary_color VARCHAR(7) DEFAULT '#1976d2', -- Hex color
    secondary_color VARCHAR(7) DEFAULT '#dc004e',
    branding_config JSONB DEFAULT '{}', -- Custom branding settings
    
    -- Contact Information
    email VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100),
    website_url TEXT,
    
    -- Settings
    timezone VARCHAR(50) DEFAULT 'UTC',
    locale VARCHAR(10) DEFAULT 'en',
    max_students INTEGER DEFAULT 100,
    max_teachers INTEGER DEFAULT 10,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES super_admins(id)
);

-- Indexes for institutes
CREATE INDEX idx_institutes_slug ON institutes(slug);
CREATE INDEX idx_institutes_status ON institutes(subscription_status);
CREATE INDEX idx_institutes_active ON institutes(is_active);
CREATE INDEX idx_institutes_expiry ON institutes(subscription_expiry_date);

-- ============================================================================
-- INSTITUTE SUBSCRIPTIONS TABLE
-- ============================================================================

CREATE TABLE institute_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Subscription details
    plan subscription_plan_enum NOT NULL,
    status subscription_status_enum NOT NULL,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Pricing
    price_amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    billing_cycle VARCHAR(20) DEFAULT 'monthly', -- monthly, quarterly, yearly
    
    -- Payment
    payment_status VARCHAR(20) DEFAULT 'pending', -- pending, paid, failed, refunded
    payment_method VARCHAR(50),
    transaction_id VARCHAR(255),
    payment_date TIMESTAMP WITH TIME ZONE,
    
    -- Features
    features_json JSONB DEFAULT '{}', -- Custom features for this subscription
    
    -- Auto-renewal
    auto_renew BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES super_admins(id)
);

-- Indexes for subscriptions
CREATE INDEX idx_subscriptions_institute ON institute_subscriptions(institute_id);
CREATE INDEX idx_subscriptions_status ON institute_subscriptions(status);
CREATE INDEX idx_subscriptions_dates ON institute_subscriptions(start_date, end_date);
CREATE INDEX idx_subscriptions_payment ON institute_subscriptions(payment_status);

-- ============================================================================
-- AUDIT LOG TABLE (for tracking important changes)
-- ============================================================================

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID REFERENCES institutes(id) ON DELETE SET NULL,
    user_id UUID, -- Generic user ID
    user_type user_type_enum,
    
    -- Action details
    action VARCHAR(100) NOT NULL, -- e.g., 'create', 'update', 'delete'
    entity_type VARCHAR(100) NOT NULL, -- e.g., 'course', 'student', 'exam'
    entity_id UUID,
    
    -- Changes
    old_values JSONB,
    new_values JSONB,
    
    -- Metadata
    ip_address INET,
    user_agent TEXT,
    
    -- Timestamp
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for audit logs
CREATE INDEX idx_audit_logs_institute ON audit_logs(institute_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);

-- ============================================================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to tables with updated_at
CREATE TRIGGER update_super_admins_updated_at
    BEFORE UPDATE ON super_admins
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_institutes_updated_at
    BEFORE UPDATE ON institutes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON institute_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE super_admins IS 'Platform administrators with global access';
COMMENT ON TABLE institutes IS 'Educational institutes using the platform';
COMMENT ON TABLE institute_subscriptions IS 'Subscription history and billing for institutes';
COMMENT ON TABLE audit_logs IS 'System-wide audit trail for important actions';
