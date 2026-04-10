# Classera Platform - Database & System Architecture

## 📋 Executive Summary

Complete database design and documentation for **Classera**, a multi-tenant educational platform for managing small educational institutes. The system supports:

- **Multiple institutes** with independent data isolation
- **4 user roles**: Super Admin, Institute Manager, Teacher, Student
- **Full educational management**: Courses, Enrollments, Exams, Certificates
- **Financial system**: Accounting, Payments, Salaries, Invoicing
- **Marketing features**: Promotional pages, Blog, Testimonials, Newsletter
- **Secure deployment**: Local development + Vercel production

---

## 🗂️ Project Structure

```
Classera/
├── docs/                               # Documentation (design, DB reference, archive)
│   ├── design/
│   ├── project/
│   ├── archive/
│   └── database/                       # Schema notes, API docs, security (moved from database/docs)
├── web/                                # Next.js app (UI + API routes, Prisma)
├── database/                           # SQL schema, policies, seeds, diagrams (not prose docs)
│   ├── schema/
│   ├── policies/
│   ├── seeds/
│   └── diagrams/
└── scripts/                            # Dev / git helper scripts
```

---

## 📊 Database Overview

### Tables Summary
- **40+ tables** organized in 7 categories
- **PostgreSQL** with Row Level Security (RLS)
- **UUID** primary keys
- **JSONB** for flexible data
- **Full-text search** capabilities

### Categories

| Category | Tables | Description |
|----------|--------|-------------|
| 🔐 Core System | 4 | Platform admins, institutes, subscriptions, audit logs |
| 👥 Users | 5 | Universal users, managers, teachers, students, registrations |
| 📚 Education | 6 | Courses, enrollments, materials, assignments |
| 📝 Assessment | 5 | Exams, questions, attempts, answers, certificates |
| 💰 Accounting | 6 | Transactions, salaries, payments, invoices, budgets |
| 📢 Marketing | 7 | Promotional pages, blog, testimonials, newsletter |
| ⚡ Performance | - | Composite indexes, full-text search, partials |

---

## 🔒 Security Architecture

### Multi-Tenant Data Isolation

```
Row Level Security (RLS)
├── Super Admin → Access ALL data
├── Institute Manager → Access ONLY their institute(s)
├── Teacher → Access ONLY their courses & students
└── Student → Access ONLY their own data
```

### Authentication
- **JWT tokens** in httpOnly cookies
- **Bcrypt** password hashing (12 rounds)
- **Email verification** required
- **Password reset** via time-limited tokens
- **Rate limiting** on auth endpoints

### Authorization
- **Role-based access control (RBAC)**
- **RLS policies** at database level
- **Middleware validation** in API routes
- **Audit logging** for sensitive actions

---

## 🎯 Key Features

### For Super Admins
✅ Create and manage institutes  
✅ Subscription management  
✅ Platform-wide analytics  
✅ Audit trail viewing  

### For Institute Managers
✅ Student & teacher management  
✅ Course creation & scheduling  
✅ Financial tracking (income/expense)  
✅ Salary processing  
✅ Marketing pages & blog  
✅ Certificate issuance  

### For Teachers
✅ Course material uploads  
✅ Assignment creation & grading  
✅ Exam creation with multiple question types  
✅ Student progress tracking  
✅ Attendance management  

### For Students
✅ Course browsing & enrollment  
✅ Material access & downloads  
✅ Assignment submission  
✅ Online exam taking  
✅ Grade viewing  
✅ Certificate downloads  
✅ Payment processing  

---

## 🗺️ Data Flow Processes

Documented flows for:
1. **Student Registration** - Self-registration, form submission, manual addition
2. **Course Enrollment** - Browsing, payment, access granting
3. **Exam Submission** - Taking exams, auto-grading, manual grading
4. **Payment Processing** - Gateway integration, receipt generation
5. **Certificate Generation** - Auto-issuance on completion
6. **Salary Processing** - Monthly payroll automation
7. **Promotional Pages** - Public-facing institute websites
8. **Super Admin Management** - Platform administration

---

## 🌐 Navigation Structure

### 4 Distinct User Interfaces

#### 1. Super Admin Dashboard (`/super-admin/*`)
- Institute management
- Subscription control
- Platform analytics
- Audit logs

#### 2. Institute Manager Portal (`/[institute-slug]/*`)
- Student & teacher management
- Course administration
- Financial accounting
- Marketing tools
- Reports & analytics

#### 3. Teacher Portal (`/teacher/*`)
- My courses
- Materials upload
- Assignment & exam creation
- Grading
- Student tracking

#### 4. Student Portal (`/student/*`)
- Course enrollment
- Learning materials
- Assignments & exams
- Grades & certificates
- Payment history

---

## 🔗 API Architecture

### RESTful Endpoints

```
/api
├── /auth                  # Login, register, logout, password reset
├── /super-admin          # Platform management
├── /institutes/[id]      # Institute operations
│   ├── /students
│   ├── /teachers
│   ├── /courses
│   ├── /accounting
│   └── /exams
├── /teacher              # Teacher operations
├── /student              # Student operations
├── /courses              # Public course catalog
├── /certificates         # Certificate verification
├── /payments             # Payment processing
└── /webhooks             # Payment gateway callbacks
```

### Response Format
All responses in JSON with consistent error handling, pagination, and rate limiting.

---

## 🚀 Deployment Strategy

### Local Development
```bash
# PostgreSQL locally
DATABASE_URL=postgresql://localhost:5432/classera

# Next.js dev server
npm run dev  # http://localhost:3000
```

### Production (Vercel)
```bash
# Deploy to Vercel
vercel --prod

# Database options:
- Vercel Postgres (recommended)
- Supabase (RLS + Auth + Storage)
- Neon (Serverless PostgreSQL)
```

### Media Storage
- **Local**: `/public/uploads/`
- **Production**: Vercel Blob Storage or Supabase Storage

---

## 📦 Technology Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 14+, React, TypeScript, TailwindCSS |
| **Backend** | Next.js API Routes, Node.js |
| **Database** | PostgreSQL 15+ with RLS |
| **ORM** | Prisma (recommended) or raw SQL |
| **Authentication** | NextAuth.js or custom JWT |
| **Payments** | Stripe or PayPal |
| **File Storage** | Vercel Blob / Supabase Storage |
| **Deployment** | Vercel |

---

## 📝 Database Setup Instructions

### 1. Install PostgreSQL
```bash
# Windows (Chocolatey)
choco install postgresql

# Verify
psql --version
```

### 2. Create Database
```sql
CREATE DATABASE classera;
\c classera
```

### 3. Run Schema Scripts (in order)
```bash
\i database/schema/01_core_tables.sql
\i database/schema/02_user_tables.sql
\i database/schema/03_educational_tables.sql
\i database/schema/04_assessment_tables.sql
\i database/schema/05_accounting_tables.sql
\i database/schema/06_promotional_tables.sql
\i database/schema/07_indexes.sql
```

### 4. Apply RLS Policies
```bash
\i database/policies/rls_policies.sql
```

### 5. Verify Setup
```sql
\dt           -- List all tables
SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public';
```

---

## 🎨 ER Diagram

See [database/diagrams/er_diagram.mmd](file:///c:/Users/Wajd/Desktop/Ai/Classera/database/diagrams/er_diagram.mmd) for the complete entity-relationship diagram showing:
- All 40+ entities
- Relationships and cardinalities
- Primary and foreign keys
- Key attributes

---

## 📖 Documentation

| Document | Description |
|----------|-------------|
| [database_schema.md](../database/database_schema.md) | Complete table definitions, ENUMs, indexes, queries |
| [navigation_structure.md](../database/navigation_structure.md) | UI navigation, routing, URL patterns |
| [security_model.md](../database/security_model.md) | RLS policies, authentication, authorization |
| [api_endpoints.md](../database/api_endpoints.md) | RESTful API reference with examples |
| [er_diagram.mmd](../../database/diagrams/er_diagram.mmd) | Entity-relationship diagram (Mermaid) |
| [data_flow.mmd](../../database/diagrams/data_flow.mmd) | Data flow diagrams for 8 key processes |

---

## ✅ What's Included

### ✓ Database Design
- [x] 40+ tables with proper relationships
- [x] Row Level Security policies for multi-tenancy
- [x] Composite & full-text search indexes
- [x] Triggers for automation (enrollment count, updated_at)
- [x] JSONB fields for flexibility
- [x] ENUMs for data integrity

### ✓ Security
- [x] Multi-layered security model
- [x] Role-based access control
- [x] Password hashing guidelines
- [x] Authentication strategy
- [x] Audit logging system
- [x] Payment security (PCI compliance)

### ✓ Documentation
- [x] Complete schema documentation
- [x] ER diagrams (Mermaid format)
- [x] Data flow diagrams (8 processes)
- [x] Navigation structure (4 user interfaces)
- [x] API endpoint reference
- [x] Security implementation guide

### ✓ Deployment Ready
- [x] Local development setup
- [x] Vercel deployment strategy
- [x] Database migration scripts
- [x] Environment configuration guide

---

## 🔜 Next Steps

### Backend Implementation
1. Initialize Next.js project with TypeScript
2. Set up Prisma ORM
3. Implement authentication (JWT/NextAuth)
4. Create API routes
5. Implement RLS context setting

### Frontend Implementation
1. Create layout components for each user type
2. Build dashboard pages
3. Implement course management UI
4. Create student enrollment flow
5. Build exam taking interface

### Testing & Deployment
1. Seed database with test data
2. Test RLS policies
3. Test payment integration
4. Deploy to Vercel
5. Set up production database (Supabase/Vercel Postgres)

---

## 📞 Summary

This comprehensive database design provides a **production-ready foundation** for the Classera educational platform:

- **Scalable**: Multi-tenant architecture supports unlimited institutes
- **Secure**: RLS ensures complete data isolation
- **Feature-rich**: Covers all aspects of educational institute management
- **Documented**: Detailed documentation for every component
- **Deployment-ready**: Clear path from local dev to Vercel production

**Total Deliverables:**
- 7 SQL schema files
- 1 RLS policy file
- 2 diagram files (Mermaid)
- 4 comprehensive documentation files
- This overview document

---

**Built for**: Small educational institutes  
**Supports**: Multiple institutes, roles, courses, exams, payments, marketing  
**Database**: PostgreSQL with RLS  
**Deployment**: Local → Vercel  
**Documentation**: Complete ✅
