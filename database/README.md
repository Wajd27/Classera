# Classera Database - Setup Instructions

## 📋 Prerequisites

- PostgreSQL 15+ installed
- Windows OS
- Command Prompt or PowerShell

---

## 🚀 Quick Start (Automated)

### Option 1: Using Batch Script (Recommended)

1. نشغل ملف Setup:
```bash
cd C:\Users\Wajd\Desktop\Ai\Classera\database
setup_database.bat
```

2. أدخل كلمة مرور PostgreSQL عند الطلب

3. انتظر حتى ينته Setup (دقيقتين تقريباً)

✅ **تم!** قاعدة البيانات جاهزة مع بيانات تجريبية.

---

## 🔧 Option 2: Manual Setup

إذا واجهت مشاكل مع الـ Batch Script، استخدم الخطوات اليدوية:

### Step 1: Create Database
```bash
psql -U postgres -h localhost
```

```sql
DROP DATABASE IF EXISTS classera;
CREATE DATABASE classera;
\c classera
```

### Step 2: Run Schema Files (بالترتيب)
```bash
cd C:\Users\Wajd\Desktop\Ai\Classera\database

psql -U postgres -d classera -f schema\01_core_tables.sql
psql -U postgres -d classera -f schema\02_user_tables.sql
psql -U postgres -d classera -f schema\03_educational_tables.sql
psql -U postgres -d classera -f schema\04_assessment_tables.sql
psql -U postgres -d classera -f schema\05_accounting_tables.sql
psql -U postgres -d classera -f schema\06_promotional_tables.sql
psql -U postgres -d classera -f schema\07_indexes.sql
psql -U postgres -d classera -f schema\08_essential_tables.sql
```

### Step 3: Apply RLS Policies
```bash
psql -U postgres -d classera -f policies\rls_policies.sql
psql -U postgres -d classera -f policies\rls_policies_essential.sql
```

### Step 4: Load Seed Data
```bash
psql -U postgres -d classera -f seeds\sample_data.sql
psql -U postgres -d classera -f seeds\mock_data_expanded.sql
```

`mock_data_expanded.sql` adds sessions, payments, exams, assignments, certificates, blog, and testimonials (requires `schema\09_session_management.sql` applied first).

---

## Operational scripts (English reference)

Scripts under `database/scripts/` (paths use `/` for cross-platform docs):

| Script | Purpose |
|--------|---------|
| [`scripts/enable_uuid.sql`](scripts/enable_uuid.sql) | `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";` before UUID defaults work. |
| [`scripts/verify_production_rls.sql`](scripts/verify_production_rls.sql) | Run as the **application** DB user: `rolbypassrls` and RLS flags on core tables (see [DEPLOYMENT.md](../docs/project/DEPLOYMENT.md)). |
| [`scripts/grant_classera_app_role.sql`](scripts/grant_classera_app_role.sql) | Template for a non-`BYPASSRLS` app role (`classera_app`). |
| [`scripts/refresh_no_seed.ps1`](scripts/refresh_no_seed.ps1) | Windows: reset schema from SQL files without seeds. |

CI and local Prisma workflows: [../docs/project/CI_AND_TESTING.md](../docs/project/CI_AND_TESTING.md).

---

## ✅ Verify Setup

اختبر قاعدة البيانات:

```bash
psql -U postgres -d classera -f test_database.sql
```

يجب أن ترى:
- ✅ ~48 جدول
- ✅ بيانات في الجداول الرئيسية
- ✅ RLS policies مفعلة
- ✅ Indexes موجودة

---

## 🔑 Default Login Credentials

تسجيلات الدخول التجريبية:

| الدور | Email | Password |
|-------|-------|----------|
| **Super Admin** | admin@classera.com | Admin@123 |
| **Manager** | manager1@abc.com | Manager@123 |
| **Teacher** | teacher1@abc.com | Teacher@123 |
| **Student** | student1@example.com | Student@123 |

---

## 📊 Sample Data Includes

- **3 Institutes**: ABC Academy, XYZ Institute, Tech Learning Center
- **2 Managers**: أحمد السالم، سارة محمد
- **3 Teachers**: د. خالد حسن، د. فاطمة علي، أ. عمر عبدالله
- **5 Students**: محمد أحمد، عائشة حسن، علي إبراهيم، ليلى خالد، يوسف ناصر
- **4 Courses**: Web Development, React.js, Mathematics, Digital Marketing
- **7 Enrollments**: طلاب مسجلين في دورات مختلفة
- **Notifications**: إشعارات تجريبية
- **Messages**: رسائل بين الطلاب والأساتذة
- **Attendance**: سجلات حضور

---

## 🗄️ Database Connection Info

```
Host: localhost
Port: 5432
Database: classera
Username: postgres
Password: YOUR_PASSWORD
```

### Connection String للـ Next.js:
```
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/classera"
```

---

## 🔍 Useful Commands

### Connect to Database
```bash
psql -U postgres -d classera
```

### List All Tables
```sql
\dt
```

### View Table Structure
```sql
\d+ users
```

### Count Records
```sql
SELECT COUNT(*) FROM users;
```

### View RLS Policies
```sql
\d+ courses
SELECT * FROM pg_policies WHERE tablename = 'courses';
```

---

## ⚠️ Troubleshooting

### Problem: "psql is not recognized"
**Solution**: أضف PostgreSQL إلى PATH:
```
C:\Program Files\PostgreSQL\15\bin
```

### Problem: "password authentication failed"
**Solution**: تأكد من كلمة المرور الصحيحة أو عدل ملف `pg_hba.conf`

### Problem: "database already exists"
**Solution**: احذف القاعدة أولاً:
```sql
DROP DATABASE classera;
```

### Problem: "permission denied"
**Solution**: شغل Command Prompt كـ Administrator

---

## 📈 Next Steps

بعد Setup قاعدة البيانات:

1. ✅ قاعدة البيانات جاهزة
2. 🔄 انتقل لتطبيق الويب `web/` (Next.js + Prisma)
3. 🔄 إعداد Prisma ORM
4. 🔄 Authentication System
5. 🔄 API Development

**Technical docs (schema, APIs, security):** see [../docs/database/](../docs/database/).

---

## 📝 Notes

- جميع كلمات المرور مشفرة بـ bcrypt
- RLS Policies مفعلة على جميع الجداول
- البيانات التجريبية آمنة للحذف في Production
- يمكنك إضافة المزيد من seed data حسب الحاجة

---

**Database Ready! السابقة قاعدة البيانات جاهزة للاستخدام! 🎉**
