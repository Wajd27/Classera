# Classera Database Schema Documentation

## Overview

The Classera database is designed as a multi-tenant educational platform supporting multiple institutes, each with independent data isolation using PostgreSQL Row Level Security (RLS). The schema consists of **40+ tables** organized into 7 main categories.

---

## Table Categories

### 1. Core System Tables (3 tables)
- **`super_admins`** - Platform administrators
- **`institutes`** - Educational institute information
- **`institute_subscriptions`** - Subscription history and billing
- **`audit_logs`** - System-wide audit trail

### 2. User Management (5 tables)
- **`users`** - Universal user table for all user types
- **`institute_managers`** - Institute managers and permissions
- **`teachers`** - Teacher profiles and employment data
- **`students`** - Student profiles and academic records
- **`student_registration_forms`** - Registration form submissions

### 3. Educational Content (6 tables)
- **`courses`** - Courses offered by institutes
- **`course_enrollments`** - Student course enrollments
- **`course_materials`** - Learning resources (videos, PDFs, etc.)
- **`material_access_logs`** - Track student access to materials
- **`assignments`** - Course assignments
- **`assignment_submissions`** - Student assignment submissions

### 4. Assessment System (5 tables)
- **`exams`** - Exam definitions
- **`exam_questions`** - Questions with multiple types (MCQ, essay, etc.)
- **`exam_attempts`** - Student exam attempts
- **`exam_answers`** - Individual question answers
- **`certificates`** - Certificates issued to students

### 5. Accounting & Finance (6 tables)
- **`expense_categories`** - Expense category definitions
- **`accounting_transactions`** - All financial transactions
- **`teacher_salaries`** - Teacher salary records
- **`student_payments`** - Student fee payments
- **`invoices`** - Invoice management
- **`budgets`** - Budget planning and tracking

### 6. Promotional System (7 tables)
- **`resource_library`** - Shared resources for institute members
- **`promotional_pages`** - Institute landing pages
- **`promotional_courses`** - Featured courses on promo pages
- **`blog_posts`** - News and updates
- **`testimonials`** - Student reviews
- **`contact_submissions`** - Contact form entries
- **`newsletter_subscribers`** - Newsletter management

### 7. Session Management (3 tables) ⭐ NEW
- **`course_sessions`** - Individual class sessions (virtual/physical/hybrid)
- **`session_requirements`** - Requirements for sessions (equipment, software, materials)
- **`student_session_preparations`** - Student preparation tracking

### 8. Essential Utilities (8 tables)
- **`notifications`** - User notifications
- **`messages`** - Internal messaging system
- **`attendance`** - Session attendance tracking
- **`user_sessions`** - Authentication sessions
- **`email_queue`** - Email delivery queue
- **`file_uploads`** - File metadata and tracking
- **`system_settings`** - Platform configuration
- **`scheduled_tasks`** - Background job scheduling

---

## Key Design Decisions

### Multi-Tenancy via RLS
- All institute-specific tables include `institute_id` foreign key
- Row Level Security policies enforce data isolation
- Super admins bypass RLS with override access
- Each user role (manager, teacher, student) has specific access policies

### User Type Hierarchy
```
user_type_enum:
├── super_admin (Platform level)
├── institute_manager (Institute level)
├── teacher (Institute level)
└── student (Institute level)
```

### Data Isolation Strategy
1. **Super Admins**: Access all data across all institutes
2. **Institute Managers**: Full access within their institute(s)
3. **Teachers**: Access to their courses, students, and materials
4. **Students**: Access to their own data and enrolled courses

---

## Critical Relationships

### Enrollment Pipeline
```
student → student_registration_forms → users → students → course_enrollments → courses
```

### Course Delivery
```
courses → course_materials → material_access_logs (tracking)
courses → assignments → assignment_submissions
courses → exams → exam_attempts → exam_answers
```

### Financial Flow
```
course_enrollments → student_payments → accounting_transactions
teachers → teacher_salaries → accounting_transactions
```

### Certificate Issuance
```
course_enrollments (completed) → certificates (auto-generated)
```

---

## ENUMs and Types

### User & Status
- `user_type_enum`: super_admin, institute_manager, teacher, student
- `registration_source_enum`: self_registration, form_submission, institute_added, imported
- `registration_status_enum`: pending, approved, rejected, active, suspended
- `employment_status_enum`: active, on_leave, terminated, contract_ended

### Courses & Education
- `course_type_enum`: regular, intensive, workshop, seminar, bootcamp
- `course_status_enum`: draft, published, in_progress, completed, archived, cancelled
- `enrollment_status_enum`: enrolled, in_progress, completed, dropped, failed, suspended
- `material_type_enum`: video, pdf, slides, document, audio, link, other

### Assessment
- `exam_type_enum`: quiz, midterm, final, practice, placement
- `question_type_enum`: multiple_choice, true_false, short_answer, essay, fill_blank, matching
- `attempt_status_enum`: in_progress, submitted, graded, expired

### Financial
- `transaction_type_enum`: income, expense, refund, adjustment
- `payment_status_enum`: pending, partial, paid, refunded, waived
- `subscription_status_enum`: trial, active, expired, suspended, cancelled
- `subscription_plan_enum`: basic, standard, premium, enterprise

---

## Indexes Strategy

### Primary Indexes
- All tables have UUID primary keys
- Email fields are uniquely indexed
- Foreign keys are automatically indexed

### Composite Indexes
- `(institute_id, status)` - Fast filtering by institute and status
- `(student_id, course_id)` - Enrollment lookups
- `(institute_id, transaction_date, type)` - Financial reports

### Full-Text Search
- Courses: title + description
- Blog posts: title + content  
- Resources: title + description

### Partial Indexes
- Active records only (e.g., `WHERE is_active = true`)
- Pending items (e.g., `WHERE status = 'pending'`)
- Upcoming dates (e.g., `WHERE exam_date >= CURRENT_DATE`)

---

## Triggers & Automation

### Updated_at Triggers
All tables with `updated_at` column automatically update on modification

### Enrollment Count
- Automatically increment/decrement `courses.current_enrollment` when students enroll/drop

### Computed Columns
- `teacher_salaries.gross_salary` = base + bonuses + allowances + overtime
- `teacher_salaries.total_deductions` = tax + insurance + other
- `teacher_salaries.net_salary` = gross - deductions

---

## JSONB Fields

Used for flexible, extensible data:

- `institutes.branding_config` - Custom branding settings
- `users.preferences` - User preferences
- `institute_managers.permissions` - Custom role permissions
- `exams.proctoring_data` - Webcam snapshots, violations
- `promotional_pages.features_json` - Feature list
- `invoices.line_items` - Invoice line items

---

## File Storage References

The database stores **URLs only**, not binary data:

- `users.avatar_url`
- `course_materials.file_url`
- `assignment_submissions.submission_file_urls[]` (array)
- `certificates.certificate_file_url`
- `promotional_pages.hero_image_url`

**Storage Strategy:**
- Local dev: `/public/uploads/`
- Production: Vercel Blob Storage or Supabase Storage

---

## Security Features

### Password Security
- Passwords stored as `password_hash` using bcrypt
- Password reset via time-limited tokens

### Audit Trail
- `audit_logs` table tracks critical actions
- Stores old/new values as JSONB
- Captures IP address and user agent

### Email Verification
- `email_verified` flag + verification token
- Email confirmation required for sensitive actions

### Payment Security
- Payment gateway responses stored as JSONB
- Transaction references for reconciliation
- Refund tracking

---

## Performance Considerations

### Estimated Table Sizes (for 100 institutes, 10k students)
- **Large** (millions of rows): `audit_logs`, `material_access_logs`, `accounting_transactions`
- **Medium** (hundreds of thousands): `course_enrollments`, `exam_attempts`, `student_payments`
- **Small** (thousands): `courses`, `users`, `institutes`

### Partitioning Recommendations (Future)
- `audit_logs` by date (monthly/quarterly)
- `accounting_transactions` by fiscal year
- `material_access_logs` by institute_id + date

### Caching Strategy
- Cache `institutes` data (infrequent changes)
- Cache `courses` for public browsing
- Cache RLS policy results per session

---

## Migration Strategy

### Initial Setup
1. Run `01_core_tables.sql` - Create ENUMs and core tables
2. Run `02_user_tables.sql` - User management
3. Run `03_educational_tables.sql` - Courses and content
4. Run `04_assessment_tables.sql` - Exams and certificates
5. Run `05_accounting_tables.sql` - Financial tables
6. Run `06_promotional_tables.sql` - Marketing features
7. Run `07_indexes.sql` - Performance indexes
8. Run `rls_policies.sql` - Security policies

### Future Migrations
- Use tools like Prisma Migrate or raw SQL migrations
- Store migrations in `database/migrations/` with timestamps
- Always test migrations on staging before production

---

## Backup & Recovery

### Recommended Backup Schedule
- **Daily**: Full database backup
- **Hourly**: Transaction log backup (for point-in-time recovery)
- **Weekly**: Archive to cold storage

### Critical Tables for Disaster Recovery
1. `users`, `students`, `teachers`
2. `course_enrollments`, `exam_attempts`
3. `certificates`
4. `accounting_transactions`, `student_payments`
5. `institutes`, `institute_subscriptions`

---

## Example Queries

### Get all active courses for an institute
```sql
SELECT * FROM courses 
WHERE institute_id = 'institute-uuid' 
  AND status = 'published' 
  AND is_visible = true
ORDER BY start_date DESC;
```

### Student's enrolled courses with progress
```sql
SELECT c.*, ce.progress_percentage, ce.final_grade
FROM courses c
JOIN course_enrollments ce ON ce.course_id = c.id
WHERE ce.student_id = 'student-uuid'
  AND ce.enrollment_status IN ('enrolled', 'in_progress')
ORDER BY ce.enrollment_date DESC;
```

### Monthly revenue for an institute
```sql
SELECT 
    DATE_TRUNC('month', payment_date) as month,
    SUM(amount) as total_revenue
FROM student_payments
WHERE institute_id = 'institute-uuid'
  AND payment_status = 'completed'
GROUP BY month
ORDER BY month DESC;
```

### Teacher workload (courses and students)
```sql
SELECT 
    t.id,
    u.full_name,
    COUNT(DISTINCT c.id) as total_courses,
    COUNT(DISTINCT ce.student_id) as total_students
FROM teachers t
JOIN users u ON u.id = t.user_id
LEFT JOIN courses c ON c.teacher_id = t.id
LEFT JOIN course_enrollments ce ON ce.course_id = c.id
WHERE t.institute_id = 'institute-uuid'
  AND t.is_active = true
GROUP BY t.id, u.full_name;
```

---

## Next Steps

1. **Testing**: Create seed data and test all relationships
2. **Documentation**: Document all API endpoints that interact with these tables
3. **Monitoring**: Set up query performance monitoring
4. **Optimization**: Add additional indexes based on actual query patterns
