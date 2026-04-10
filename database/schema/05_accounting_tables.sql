-- ============================================================================
-- Classera Educational Platform - Accounting & Finance Tables
-- Description: Financial transactions, salaries, expenses, and payments
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE transaction_type_enum AS ENUM (
    'income',
    'expense',
    'refund',
    'adjustment'
);

CREATE TYPE income_category_enum AS ENUM (
    'course_fee',
    'exam_fee',
    'certificate_fee',
    'late_fee',
    'other_income'
);

CREATE TYPE expense_category_enum AS ENUM (
    'salary',
    'office_supplies',
    'utilities',
    'rent',
    'marketing',
    'software',
    'maintenance',
    'other_expense'
);

-- ============================================================================
-- EXPENSE CATEGORIES TABLE
-- ============================================================================

CREATE TABLE expense_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Category Information
    name VARCHAR(100) NOT NULL,
    description TEXT,
    category_type expense_category_enum,
    
    -- Budget
    monthly_budget DECIMAL(10, 2),
    annual_budget DECIMAL(10, 2),
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    
    -- Unique name per institute
    UNIQUE(institute_id, name)
);

-- Indexes for expense categories
CREATE INDEX idx_expense_categories_institute ON expense_categories(institute_id);
CREATE INDEX idx_expense_categories_active ON expense_categories(is_active);

-- ============================================================================
-- ACCOUNTING TRANSACTIONS TABLE
-- ============================================================================

CREATE TABLE accounting_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Transaction Information
    transaction_type transaction_type_enum NOT NULL,
    category VARCHAR(100) NOT NULL,
    subcategory VARCHAR(100),
    
    -- Amount
    amount DECIMAL(12, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    
    -- Details
    description TEXT NOT NULL,
    notes TEXT,
    
    -- References
    reference_type VARCHAR(50), -- e.g., 'student_payment', 'teacher_salary', 'expense'
    reference_id UUID, -- ID of related record
    invoice_number VARCHAR(100),
    receipt_number VARCHAR(100),
    
    -- Payment Details
    payment_method VARCHAR(50), -- cash, bank_transfer, credit_card, etc.
    payment_date DATE,
    
    -- Attachments
    attachment_urls TEXT[], -- Receipts, invoices, etc.
    
    -- Financial Period
    transaction_date DATE NOT NULL,
    fiscal_year INTEGER,
    fiscal_quarter INTEGER,
    fiscal_month INTEGER,
    
    -- Approval
    approved BOOLEAN DEFAULT false,
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    
    -- Status
    is_recurring BOOLEAN DEFAULT false,
    recurring_pattern VARCHAR(50), -- monthly, quarterly, annually
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id)
);

-- Indexes for transactions
CREATE INDEX idx_transactions_institute ON accounting_transactions(institute_id);
CREATE INDEX idx_transactions_type ON accounting_transactions(transaction_type);
CREATE INDEX idx_transactions_category ON accounting_transactions(category);
CREATE INDEX idx_transactions_date ON accounting_transactions(transaction_date);
CREATE INDEX idx_transactions_reference ON accounting_transactions(reference_type, reference_id);
CREATE INDEX idx_transactions_fiscal ON accounting_transactions(fiscal_year, fiscal_quarter);

-- ============================================================================
-- TEACHER SALARIES TABLE
-- ============================================================================

CREATE TABLE teacher_salaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Period
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    year INTEGER NOT NULL,
    
    -- Salary Components
    base_salary DECIMAL(10, 2) NOT NULL,
    bonuses DECIMAL(10, 2) DEFAULT 0.00,
    allowances DECIMAL(10, 2) DEFAULT 0.00,
    overtime_pay DECIMAL(10, 2) DEFAULT 0.00,
    
    -- Deductions
    tax_deduction DECIMAL(10, 2) DEFAULT 0.00,
    insurance_deduction DECIMAL(10, 2) DEFAULT 0.00,
    other_deductions DECIMAL(10, 2) DEFAULT 0.00,
    deduction_notes TEXT,
    
    -- Calculated Amounts
    gross_salary DECIMAL(10, 2) GENERATED ALWAYS AS (
        base_salary + bonuses + allowances + overtime_pay
    ) STORED,
    total_deductions DECIMAL(10, 2) GENERATED ALWAYS AS (
        tax_deduction + insurance_deduction + other_deductions
    ) STORED,
    net_salary DECIMAL(10, 2) GENERATED ALWAYS AS (
        base_salary + bonuses + allowances + overtime_pay - 
        tax_deduction - insurance_deduction - other_deductions
    ) STORED,
    
    -- Payment
    payment_date DATE,
    payment_method VARCHAR(50),
    payment_status VARCHAR(20) DEFAULT 'pending', -- pending, paid, delayed
    payment_reference VARCHAR(255),
    
    -- Notes
    notes TEXT,
    
    -- Link to transaction
    transaction_id UUID REFERENCES accounting_transactions(id),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    processed_by UUID REFERENCES users(id),
    
    -- Unique salary record per teacher per month
    UNIQUE(teacher_id, month, year)
);

-- Indexes for salaries
CREATE INDEX idx_salaries_teacher ON teacher_salaries(teacher_id);
CREATE INDEX idx_salaries_institute ON teacher_salaries(institute_id);
CREATE INDEX idx_salaries_period ON teacher_salaries(year, month);
CREATE INDEX idx_salaries_status ON teacher_salaries(payment_status);

-- ============================================================================
-- STUDENT PAYMENTS TABLE
-- ============================================================================

CREATE TABLE student_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    
    -- Payment Information
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    
    -- Type
    payment_type VARCHAR(50) DEFAULT 'course_fee', -- course_fee, exam_fee, certificate, late_fee
    description TEXT,
    
    -- Payment Details
    payment_date DATE NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    payment_status VARCHAR(20) DEFAULT 'completed', -- pending, completed, failed, refunded
    
    -- References
    transaction_reference VARCHAR(255),
    receipt_number VARCHAR(100),
    invoice_number VARCHAR(100),
    
    -- Online Payment Data
    payment_gateway VARCHAR(50), -- stripe, paypal, etc.
    gateway_transaction_id VARCHAR(255),
    gateway_response JSONB,
    
    -- Refund Information
    is_refunded BOOLEAN DEFAULT false,
    refund_amount DECIMAL(10, 2),
    refund_date DATE,
    refund_reason TEXT,
    
    -- Link to accounting transaction
    transaction_id UUID REFERENCES accounting_transactions(id),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    processed_by UUID REFERENCES users(id)
);

-- Indexes for student payments
CREATE INDEX idx_student_payments_student ON student_payments(student_id);
CREATE INDEX idx_student_payments_institute ON student_payments(institute_id);
CREATE INDEX idx_student_payments_course ON student_payments(course_id);
CREATE INDEX idx_student_payments_date ON student_payments(payment_date);
CREATE INDEX idx_student_payments_status ON student_payments(payment_status);

-- ============================================================================
-- INVOICES TABLE
-- ============================================================================

CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Invoice Information
    invoice_number VARCHAR(100) UNIQUE NOT NULL,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    
    -- Billing To
    student_id UUID REFERENCES students(id) ON DELETE SET NULL,
    billing_name VARCHAR(255) NOT NULL,
    billing_email VARCHAR(255),
    billing_address TEXT,
    
    -- Line Items
    line_items JSONB NOT NULL, -- Array of {description, quantity, unit_price, total}
    
    -- Amounts
    subtotal DECIMAL(10, 2) NOT NULL,
    tax_rate DECIMAL(5, 2) DEFAULT 0.00,
    tax_amount DECIMAL(10, 2) DEFAULT 0.00,
    discount_amount DECIMAL(10, 2) DEFAULT 0.00,
    total_amount DECIMAL(10, 2) NOT NULL,
    
    -- Payment
    amount_paid DECIMAL(10, 2) DEFAULT 0.00,
    amount_due DECIMAL(10, 2),
    payment_status VARCHAR(20) DEFAULT 'unpaid', -- unpaid, partial, paid, overdue
    
    -- Notes
    notes TEXT,
    terms TEXT,
    
    -- PDF
    invoice_pdf_url TEXT,
    
    -- Status
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id)
);

-- Indexes for invoices
CREATE INDEX idx_invoices_institute ON invoices(institute_id);
CREATE INDEX idx_invoices_student ON invoices(student_id);
CREATE INDEX idx_invoices_number ON invoices(invoice_number);
CREATE INDEX idx_invoices_status ON invoices(payment_status);
CREATE INDEX idx_invoices_date ON invoices(invoice_date);

-- ============================================================================
-- BUDGETS TABLE
-- ============================================================================

CREATE TABLE budgets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    
    -- Period
    fiscal_year INTEGER NOT NULL,
    fiscal_quarter INTEGER CHECK (fiscal_quarter BETWEEN 1 AND 4),
    
    -- Budget Amounts
    total_budget DECIMAL(12, 2) NOT NULL,
    allocated_budget DECIMAL(12, 2) DEFAULT 0.00,
    spent_amount DECIMAL(12, 2) DEFAULT 0.00,
    
    -- Category Breakdown
    category_budgets JSONB, -- {category: amount}
    
    -- Status
    is_approved BOOLEAN DEFAULT false,
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    
    -- Unique budget per period
    UNIQUE(institute_id, fiscal_year, fiscal_quarter)
);

-- Indexes for budgets
CREATE INDEX idx_budgets_institute ON budgets(institute_id);
CREATE INDEX idx_budgets_period ON budgets(fiscal_year, fiscal_quarter);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_expense_categories_updated_at
    BEFORE UPDATE ON expense_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at
    BEFORE UPDATE ON accounting_transactions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_salaries_updated_at
    BEFORE UPDATE ON teacher_salaries
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_student_payments_updated_at
    BEFORE UPDATE ON student_payments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at
    BEFORE UPDATE ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_budgets_updated_at
    BEFORE UPDATE ON budgets
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE expense_categories IS 'Expense categories for institutes';
COMMENT ON TABLE accounting_transactions IS 'All financial transactions for institutes';
COMMENT ON TABLE teacher_salaries IS 'Teacher salary records and payments';
COMMENT ON TABLE student_payments IS 'Student fee payments and transactions';
COMMENT ON TABLE invoices IS 'Invoice management for student billing';
COMMENT ON TABLE budgets IS 'Budget planning and tracking for institutes';
