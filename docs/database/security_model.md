# Classera Platform - Security Model & Access Control

## Overview

The Classera platform implements a **multi-layered security approach** using PostgreSQL Row Level Security (RLS), role-based access control (RBAC), and authentication/authorization mechanisms.

---

## Security Layers

```
┌─────────────────────────────────────────┐
│  1. Network Security                    │
│  - HTTPS/TLS encryption                 │
│  - Rate limiting                        │
│  - DDoS protection (Vercel)             │
└─────────────────────────────────────────┘
           ↓
┌─────────────────────────────────────────┐
│  2. Authentication Layer                │
│  - JWT tokens                           │
│  - Session management                   │
│  - Password hashing (bcrypt)            │
│  - Email verification                   │
└─────────────────────────────────────────┘
           ↓
┌─────────────────────────────────────────┐
│  3. Authorization Layer                 │
│  - Role-based access control (RBAC)     │
│  - Permission checks                    │
│  - Resource ownership validation        │
└─────────────────────────────────────────┘
           ↓
┌─────────────────────────────────────────┐
│  4. Database Security (RLS)             │
│  - Row Level Security policies          │
│  - Institute data isolation             │
│  - User-specific data access            │
└─────────────────────────────────────────┘
           ↓
┌─────────────────────────────────────────┐
│  5. Audit & Monitoring                  │
│  - Activity logging                     │
│  - Suspicious behavior detection        │
│  - Security alerts                      │
└─────────────────────────────────────────┘
```

---

## User Roles & Permissions

### Role Hierarchy

```
Super Admin (Platform Level)
    ├── Full access to all institutes
    ├── Manage subscriptions
    ├── Create/delete institutes
    └── View audit logs

Institute Manager (Institute Level)
    ├── Full access within their institute(s)
    ├── Manage teachers & students
    ├── Manage courses & exams
    ├── Access financial data
    └── View institute audit logs

Teacher (Institute Level)
    ├── View assigned courses
    ├── Manage course content (materials, assignments, exams)
    ├── Grade students
    ├── View enrolled students
    └── View own salary information (read-only)

Student (Institute Level)
    ├── View enrolled courses
    ├── Access course materials
    ├── Submit assignments & take exams
    ├── View own grades & certificates
    └── Make payments
```

### Permission Matrix

| Resource | Super Admin | Institute Manager | Teacher | Student |
|----------|-------------|-------------------|---------|---------|
| **Institutes** | CRUD | R (own), U (own) | R (own) | R (own) |
| **Users** | CRUD | CRUD (institute) | R (course students) | R (self) |
| **Courses** | CRUD | CRUD (institute) | RU (assigned), C (if permitted) | R (enrolled/public) |
| **Enrollments** | CRUD | CRUD (institute) | R (assigned courses) | R (self), C (enroll) |
| **Materials** | CRUD | CRUD (institute) | CRUD (assigned courses) | R (enrolled courses) |
| **Assignments** | CRUD | CRUD (institute) | CRUD (assigned courses) | R (enrolled), C (submit) |
| **Exams** | CRUD | CRUD (institute) | CRUD (assigned courses) | R (enrolled), C (attempt) |
| **Grades** | CRUD | R (institute) | RU (assigned courses) | R (self) |
| **Payments** | CRUD | CRUD (institute) | R (self) | R (self), C (pay) |
| **Accounting** | CRUD | CRUD (institute) | R (self salary) | - |
| **Certificates** | CRUD | CRUD (institute) | R (issued) | R (self) |
| **Promotional** | CRUD | CRUD (institute) | - | R (public) |

**Legend**: C = Create, R = Read, U = Update, D = Delete

---

## Row Level Security (RLS) Implementation

### Helper Functions

#### Authentication Context
```sql
-- Set user ID in session (called after login)
SET app.current_user_id = 'user-uuid';

-- Retrieve current user
SELECT auth.user_id();  -- Returns UUID

-- Get user type
SELECT auth.user_type();  -- Returns user_type_enum

-- Check if super admin
SELECT auth.is_super_admin();  -- Returns BOOLEAN
```

#### Institute Access

```sql
-- Get institutes user has access to
SELECT auth.user_institute_ids();  -- Returns UUID[]

-- Check specific institute access
SELECT auth.is_institute_manager('institute-uuid');
SELECT auth.is_teacher('institute-uuid');
SELECT auth.is_student('institute-uuid');
```

### Policy Examples

#### Institutes Table
```sql
-- Super admins see all
CREATE POLICY "super_admin_all" ON institutes
  FOR ALL USING (auth.is_super_admin());

-- Managers see their institutes
CREATE POLICY "managers_own" ON institutes
  FOR SELECT USING (id = ANY(auth.user_institute_ids()));
```

#### Students Table
```sql
-- Students see themselves
CREATE POLICY "students_self" ON students
  FOR SELECT USING (user_id = auth.user_id());

-- Managers can manage students in their institutes
CREATE POLICY "managers_institute_students" ON students
  FOR ALL USING (auth.is_institute_manager(institute_id));
```

#### Courses Table
```sql
-- Public courses visible to all
CREATE POLICY "public_courses" ON courses
  FOR SELECT USING (status = 'published' AND is_visible = true);

-- Teachers can update their courses
CREATE POLICY "teachers_own_courses" ON courses
  FOR UPDATE USING (
    teacher_id IN (SELECT id FROM teachers WHERE user_id = auth.user_id())
  );
```

### RLS Policy Patterns

1. **Super Admin Override**: Super admins bypass all restrictions
2. **Institute Isolation**: Data filtered by `institute_id`
3. **Self-Access**: Users can always access their own data
4. **Role-Based**: Permissions based on `user_type`
5. **Ownership**: Entity creators have special access

---

## Authentication

### JWT Token Structure

```javascript
{
  "userId": "uuid",
  "userType": "institute_manager",
  "instituteIds": ["uuid1", "uuid2"],
  "email": "user@example.com",
  "iat": 1234567890,
  "exp": 1234574890  // 7 days
}
```

### Token Storage
- **Access Token**: httpOnly cookie (secure, sameSite: strict)
- **Refresh Token**: httpOnly cookie (longer expiry)
- Never stored in localStorage (XSS protection)

### Password Security

```javascript
// Hashing (backend)
const bcrypt = require('bcrypt');
const saltRounds = 12;
const passwordHash = await bcrypt.hash(plainPassword, saltRounds);

// Verification
const isValid = await bcrypt.compare(plainPassword, passwordHash);
```

### Password Requirements
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (recommended)

---

## Authorization Middleware

### Next.js API Route Protection

```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const token = request.cookies.get('accessToken');
  
  if (!token) {
    return NextResponse.redirect('/login');
  }
  
  const user = verifyJWT(token);
  
  // Role-based routing
  if (request.nextUrl.pathname.startsWith('/super-admin')) {
    if (user.userType !== 'super_admin') {
      return NextResponse.redirect('/unauthorized');
    }
  }
  
  if (request.nextUrl.pathname.startsWith('/teacher')) {
    if (user.userType !== 'teacher') {
      return NextResponse.redirect('/unauthorized');
    }
  }
  
  // Continue
  return NextResponse.next();
}
```

### API Route Authorization

```typescript
// /api/courses/[id]/route.ts
export async function PUT(req: Request, { params }) {
  const user = await getAuthUser(req);
  const course = await getCourse(params.id);
  
  // Check authorization
  if (user.userType === 'super_admin') {
    // Allow
  } else if (user.userType === 'institute_manager') {
    if (!user.instituteIds.includes(course.institute_id)) {
      return new Response('Forbidden', { status: 403 });
    }
  } else if (user.userType === 'teacher') {
    if (course.teacher_id !== user.teacherId) {
      return new Response('Forbidden', { status: 403 });
    }
  } else {
    return new Response('Forbidden', { status: 403 });
  }
  
  // Proceed with update
  await updateCourse(params.id, data);
  return Response.json({ success: true });
}
```

---

## Database Connection Security

### Connection String (Production)
```bash
# Environment variables (.env.production)
DATABASE_URL="postgresql://user:password@host:5432/classera?sslmode=require"
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10
DATABASE_SSL_CA=/path/to/ca-cert.pem
```

### Setting User Context in Queries

```typescript
// Before each database query
async function setUserContext(userId: string) {
  await db.query(`SET app.current_user_id = '${userId}'`);
}

// In API route
export async function GET(req: Request) {
  const user = await getAuthUser(req);
  await setUserContext(user.id);
  
  // RLS policies will now apply automatically
  const students = await db.query('SELECT * FROM students');
  // Only returns students the user has access to
}
```

---

## Payment Security

### PCI Compliance
- **Never store** credit card numbers
- Use tokenization via payment gateway (Stripe, PayPal)
- Store only:
  - Last 4 digits (for display)
  - Payment method type
  - Gateway transaction ID

### Payment Flow

```
1. Student initiates payment
   ↓
2. Generate invoice (internal)
   ↓
3. Redirect to payment gateway (Stripe Checkout)
   ↓
4. Gateway processes payment
   ↓
5. Webhook callback to /api/webhooks/stripe
   ↓
6. Verify webhook signature
   ↓
7. Record payment in database
   ↓
8. Grant course access
   ↓
9. Send receipt email
```

### Webhook Verification

```typescript
// /api/webhooks/stripe/route.ts
import { verifyStripeSignature } from '@/lib/stripe';

export async function POST(req: Request) {
  const signature = req.headers.get('stripe-signature');
  const body = await req.text();
  
  // Verify signature
  if (!verifyStripeSignature(body, signature)) {
    return new Response('Invalid signature', { status: 400 });
  }
  
  const event = JSON.parse(body);
  
  if (event.type === 'payment_intent.succeeded') {
    await recordPayment(event.data.object);
  }
  
  return Response.json({ received: true });
}
```

---

## Exam Security & Proctoring

### Exam Taking Security

1. **Time Enforcement**:
   - Server-side timer validation
   - Auto-submit when time expires
   - Cannot extend time client-side

2. **Answer Submission**:
   - Incremental saves (prevent data loss)
   - Server-side validation
   - Submission timestamp verification

3. **Attempt Tracking**:
```sql
-- Ensure max attempts not exceeded
CREATE FUNCTION check_exam_attempts() 
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM exam_attempts 
      WHERE exam_id = NEW.exam_id 
      AND student_id = NEW.student_id) >= 
     (SELECT max_attempts FROM exams WHERE id = NEW.exam_id)
  THEN
    RAISE EXCEPTION 'Maximum attempts exceeded';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

4. **Proctoring Features** (Optional):
   - Webcam snapshots (stored in proctoring_data JSONB)
   - Browser lockdown mode
   - Tab switching detection
   - Copy-paste prevention

---

## File Upload Security

### Allowed File Types

```typescript
const ALLOWED_FILE_TYPES = {
  images: ['image/jpeg', 'image/png', 'image/webp'],
  documents: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  videos: ['video/mp4', 'video/webm'],
  archives: ['application/zip']
};

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
```

### Upload Validation

```typescript
async function validateUpload(file: File) {
  // Check file type
  if (!ALLOWED_FILE_TYPES[category].includes(file.type)) {
    throw new Error('Invalid file type');
  }
  
  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('File too large');
  }
  
  // Check file extension
  const ext = file.name.split('.').pop();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error('Invalid file extension');
  }
  
  // Virus scan (optional, using ClamAV or cloud service)
  await virusScan(file);
  
  return true;
}
```

### Secure File Storage

```typescript
// Generate unique filename
const filename = `${uuidv4()}_${Date.now()}.${ext}`;
const path = `uploads/${instituteId}/${category}/${filename}`;

// Upload to storage
if (process.env.NODE_ENV === 'production') {
  // Vercel Blob or Supabase Storage
  const { url } = await uploadToBlob(file, path);
  return url;
} else {
  // Local filesystem
  await writeFile(`./public/${path}`, file);
  return `/${path}`;
}
```

---

## Rate Limiting

### API Rate Limits

```typescript
// Limit by IP address
const RATE_LIMITS = {
  '/api/auth/login': { requests: 5, window: '15m' },
  '/api/auth/register': { requests: 3, window: '1h' },
  '/api/*': { requests: 100, window: '1m' }
};

// Implement with Redis or in-memory store
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests, please try again later.'
});
```

---

## Audit Logging

### Logged Actions

- User login/logout
- Profile changes
- Course creation/deletion
- Student enrollment
- Grade changes
- Payment transactions
- Subscription changes
- Password resets
- Failed login attempts

### Audit Log Entry

```typescript
async function logAction(action: string, entityType: string, entityId: string, changes: any) {
  await db.insert('audit_logs', {
    user_id: currentUser.id,
    user_type: currentUser.type,
    institute_id: currentUser.instituteId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    old_values: changes.old,
    new_values: changes.new,
    ip_address: req.ip,
    user_agent: req.headers['user-agent']
  });
}

// Usage
await logAction('update', 'course', courseId, {
  old: { title: 'Old Title', price: 100 },
  new: { title: 'New Title', price: 150 }
});
```

---

## Security Best Practices

### Environment Variables
- Never commit `.env` files
- Use different secrets for dev/staging/production
- Rotate secrets regularly

### HTTPS/SSL
- Enforce HTTPS in production
- Use HSTS headers
- Valid SSL certificates (Let's Encrypt)

### XSS Prevention
- Sanitize user input
- Use React's automatic escaping
- Set Content-Security-Policy headers

### CSRF Protection
- Use CSRF tokens for forms
- SameSite cookie attributes
- Verify origin headers

### SQL Injection Prevention
- Use parameterized queries (Prisma, pg)
- Never concatenate user input into SQL
- RLS policies use parameterized functions

### Dependency Security
- Regular `npm audit`
- Automated dependency updates (Dependabot)
- Monitor for security advisories

---

## Incident Response

### Security Breach Protocol

1. **Detect**: Monitoring alerts
2. **Assess**: Determine scope and impact
3. **Contain**: Revoke compromised credentials
4. **Eradicate**: Remove malicious access
5. **Recover**: Restore normal operations
6. **Learn**: Update security measures

### Emergency Actions

```sql
-- Suspend user immediately
UPDATE users SET is_blocked = true WHERE id = 'compromised-user-id';

-- Revoke all sessions
DELETE FROM user_sessions WHERE user_id = 'compromised-user-id';

-- Audit all actions
SELECT * FROM audit_logs WHERE user_id = 'compromised-user-id' ORDER BY created_at DESC;
```

---

## Compliance & Privacy

### GDPR Compliance
- Data export functionality
- Right to be forgotten (account deletion)
- Consent tracking
- Privacy policy agreement

### Data Retention
- Student records: 7 years after graduation
- Financial records: 7 years
- Audit logs: 1 year
- User sessions: 30 days

---

## Production: application database role and RLS

The web app should **not** use a PostgreSQL superuser or any role with **`BYPASSRLS`** for `DATABASE_URL` in staging or production. If the connection bypasses RLS, tenant isolation depends only on application-level `where` clauses.

**Recommended pattern**

1. Create a dedicated login role, e.g. `classera_app`, with **`NOBYPASSRLS`** (default for non-superusers).
2. Grant **`CONNECT`** on the database and **`USAGE`** on schemas that hold application tables (typically `public`, and **`auth`** if you use helpers such as `auth.user_id()` from `database/policies/rls_policies.sql`).
3. Grant table privileges required for your API (often `SELECT`/`INSERT`/`UPDATE`/`DELETE` on application tables, following least privilege).
4. Apply and keep **RLS enabled** as in `database/policies/rls_policies.sql` (and related migrations).

Operational steps and hosting env vars: **[Production deployment](../project/DEPLOYMENT.md)**. SQL template for a `classera_app` role: **`database/scripts/grant_classera_app_role.sql`**.

**Post-deploy checks (application role)**

1. Connect with the **same** credentials as `DATABASE_URL` and run **`database/scripts/verify_production_rls.sql`** — expect `rolbypassrls = false` for `current_user` and `rls_enabled = true` on listed tables.
2. Optional HTTP smoke: **`web/scripts/smoke-deploy.ts`** against your public URL (see [DEPLOYMENT.md](../project/DEPLOYMENT.md) §0).

**Session variables**

The Next.js app sets PostgreSQL session variables on each transactional request via `web/lib/rls.ts` (`set_config('app.current_user_id', …)` and `app.current_user_type`). Policies that call `auth.user_id()` rely on these settings. The application database user must be allowed to run these `set_config` calls on its own connection (normal for session-local GUCs).

**Defense in depth**

Even with RLS on, route handlers apply explicit institute scoping when RLS is absent or bypassed (e.g. some local setups). In production, treat **RLS + non-bypass role** as the source of truth and keep application checks aligned with policy intent.

---

## Security Checklist

- [ ] All passwords hashed with bcrypt (salt rounds ≥ 12)
- [ ] JWT tokens in httpOnly cookies
- [ ] HTTPS enforced in production
- [ ] RLS policies enabled on all tables
- [ ] Input validation on all forms
- [ ] Rate limiting on authentication endpoints
- [ ] CSRF protection enabled
- [ ] XSS prevention (CSP headers)
- [ ] File upload validation
- [ ] Audit logging for sensitive actions
- [ ] Regular security audits
- [ ] Dependency vulnerability scanning
- [ ] Backup encryption at rest
- [ ] Database connection over SSL
- [ ] Webhook signature verification
- [ ] Email verification required
- [ ] Password reset rate limiting
- [ ] Failed login attempt tracking

---

This security model provides defense-in-depth protection for the Classera platform while maintaining usability and performance.
