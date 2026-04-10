# Classera Platform - API Endpoints Documentation

## Overview

The Classera API follows RESTful conventions with Next.js API routes. All API endpoints are under `/api/*` and return JSON responses.

---

## Base URL

- **Development**: `http://localhost:3000/api`
- **Production**: `https://your-domain.vercel.app/api`

---

## API Structure

```
/api
├── /auth                    # Authentication
├── /super-admin            # Super admin operations
├── /institutes             # Institute management
│   └── /[id]
│       ├── /students
│       ├── /teachers
│       ├── /courses
│       ├── /accounting
│       ├── /exams
│       └── /settings
├── /teacher                # Teacher-specific endpoints
├── /student                # Student-specific endpoints
├── /courses               # Public course catalog
├── /exams                 # Exam operations
├── /certificates          # Certificate management
├── /payments              # Payment processing
└── /webhooks              # Webhook handlers
```

---

## Authentication Endpoints

### POST `/api/auth/register`
Register new user account

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "password": "SecurePass123!",
  "fullName": "John Doe",
  "phone": "+1234567890",
  "userType": "student",
  "instituteId": "uuid"  // Required for non-super-admin
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "newuser@example.com",
    "fullName": "John Doe",
    "userType": "student"
  },
  "token": "jwt-token"
}
```

---

### POST `/api/auth/login`
Authenticate user

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "userType": "student",
    "instituteIds": ["uuid1"]
  },
  "token": "jwt-token"
}
```

---

### POST `/api/auth/logout`
Logout current user

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### POST `/api/auth/forgot-password`
Request password reset

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

---

### POST `/api/auth/reset-password`
Reset password with token

**Request Body:**
```json
{
  "token": "reset-token",
  "newPassword": "NewSecurePass123!"
}
```

---

## Super Admin Endpoints

All require `super_admin` role.

### GET `/api/super-admin/institutes`
List all institutes

**Query Params:**
- `page` (default: 1)
- `limit` (default: 20)
- `status` (trial|active|expired|suspended)
- `search` (institute name)

**Response:**
```json
{
  "institutes": [
    {
      "id": "uuid",
      "name": "ABC Institute",
      "slug": "abc-institute",
      "subscriptionStatus": "active",
      "subscriptionPlan": "premium",
      "expiryDate": "2025-12-31",
      "totalStudents": 1500,
      "totalCourses": 45
    }
  ],
  "pagination": {
    "total": 100,
    "page": 1,
    "pages": 5
  }
}
```

---

### POST `/api/super-admin/institutes`
Create new institute

**Request Body:**
```json
{
  "name": "New Institute",
  "slug": "new-institute",
  "email": "contact@newinstitute.com",
  "subscriptionPlan": "standard",
  "managerEmail": "manager@newinstitute.com",
  "managerName": "Jane Smith"
}
```

---

### PUT `/api/super-admin/institutes/[id]/subscription`
Update institute subscription

**Request Body:**
```json
{
  "plan": "premium",
  "expiryDate": "2026-12-31",
  "autoRenew": true
}
```

---

## Institute Endpoints

Require `institute_manager` role or higher.

### GET `/api/institutes/[id]/students`
List all students in institute

**Query Params:**
- `page`, `limit`
- `status` (pending|approved|active|suspended)
- `search` (name or email)

**Response:**
```json
{
  "students": [
    {
      "id": "uuid",
      "fullName": "John Student",
      "email": "student@example.com",
      "enrollmentDate": "2024-01-15",
      "registrationStatus": "active",
      "totalCoursesEnrolled": 3,
      "gpa": 3.75
    }
  ],
  "pagination": { "total": 500, "page": 1, "pages": 25 }
}
```

---

### POST `/api/institutes/[id]/students`
Add new student

**Request Body:**
```json
{
  "email": "newstudent@example.com",
  "fullName": "New Student",
  "phone": "+1234567890",
  "registrationSource": "institute_added"
}
```

---

### GET `/api/institutes/[id]/students/[studentId]`
Get student details

**Response:**
```json
{
  "student": {
    "id": "uuid",
    "fullName": "John Student",
    "email": "student@example.com",
    "phone": "+1234567890",
    "enrollmentDate": "2024-01-15",
    "gpa": 3.75,
    "totalCourses": 5,
    "completedCourses": 2,
    "certificatesEarned": 1
  },
  "enrollments": [...],
  "payments": [...]
}
```

---

### GET `/api/institutes/[id]/courses`
List all courses

**Query Params:**
- `status` (draft|published|in_progress|completed)
- `teacher` (teacher ID filter)
- `type` (regular|intensive)

**Response:**
```json
{
  "courses": [
    {
      "id": "uuid",
      "title": "Web Development Bootcamp",
      "code": "WEB101",
      "courseType": "intensive",
      "status": "published",
      "teacherName": "Dr. Smith",
      "startDate": "2025-02-01",
      "endDate": "2025-05-31",
      "currentEnrollment": 25,
      "maxStudents": 30,
      "price": 999.00
    }
  ]
}
```

---

### POST `/api/institutes/[id]/courses`
Create new course

**Request Body:**
```json
{
  "title": "Advanced JavaScript",
  "code": "js-adv-2025",
  "description": "Deep dive into JavaScript...",
  "courseType": "regular",
  "teacherId": "teacher-uuid",
  "startDate": "2025-02-01",
  "endDate": "2025-05-31",
  "maxStudents": 30,
  "price": 499.00,
  "currency": "USD"
}
```

---

### GET `/api/institutes/[id]/accounting/transactions`
Get financial transactions

**Query Params:**
- `type` (income|expense)
- `from` (date)
- `to` (date)
- `category`

**Response:**
```json
{
  "transactions": [
    {
      "id": "uuid",
      "type": "income",
      "category": "course_fee",
      "amount": 499.00,
      "description": "Course enrollment - Web Dev",
      "transactionDate": "2025-01-20",
      "approved": true
    }
  ],
  "summary": {
    "totalIncome": 50000.00,
    "totalExpense": 25000.00,
    "netIncome": 25000.00
  }
}
```

---

### POST `/api/institutes/[id]/accounting/salaries/process`
Process monthly teacher salaries

**Request Body:**
```json
{
  "month": 1,
  "year": 2025
}
```

**Response:**
```json
{
  "success": true,
  "processed": 15,
  "totalAmount": 45000.00,
  "salaries": [...]
}
```

---

## Teacher Endpoints

### GET `/api/teacher/courses`
Get teacher's assigned courses

**Response:**
```json
{
  "courses": [
    {
      "id": "uuid",
      "title": "Web Development",
      "code": "WEB101",
      "enrolledStudents": 25,
      "startDate": "2025-02-01",
      "status": "in_progress"
    }
  ]
}
```

---

### GET `/api/teacher/courses/[courseId]/students`
Get enrolled students for a course

---

### POST `/api/teacher/courses/[courseId]/materials`
Upload course material

**Multipart Form:**
- `file`: File
- `title`: string
- `description`: string
- `materialType`: (video|pdf|slides|document)
- `isDownloadable`: boolean

---

### POST `/api/teacher/assignments`
Create assignment

**Request Body:**
```json
{
  "courseId": "course-uuid",
  "title": "Week 3 Project",
  "description": "Build a...",
  "maxScore": 100,
  "dueDate": "2025-02-15T23:59:59Z",
  "allowResubmission": false
}
```

---

### PUT `/api/teacher/assignments/[id]/submissions/[submissionId]/grade`
Grade assignment submission

**Request Body:**
```json
{
  "score": 85,
  "feedback": "Great work! Consider..."
}
```

---

### GET `/api/teacher/exams/[examId]/attempts`
Get all exam attempts for grading

---

## Student Endpoints

### GET `/api/student/courses`
Get enrolled courses

**Response:**
```json
{
  "courses": [
    {
      "id": "uuid",
      "title": "Web Development",
      "teacherName": "Dr. Smith",
      "progress": 45.5,
      "currentGrade": 82.3,
      "nextClass": "2025-02-05T10:00:00Z"
    }
  ]
}
```

---

### POST `/api/student/courses/[courseId]/enroll`
Enroll in a course

**Request Body:**
```json
{
  "paymentMethod": "stripe",  // Or "free" if course is free
  "couponCode": "DISCOUNT20"  // Optional
}
```

**Response:**
```json
{
  "success": true,
  "enrollmentId": "uuid",
  "paymentRequired": true,
  "amount": 499.00,
  "checkoutUrl": "https://checkout.stripe.com/..."  // If payment required
}
```

---

### GET `/api/student/courses/[courseId]/materials`
Get course materials

**Response:**
```json
{
  "materials": [
    {
      "id": "uuid",
      "title": "Introduction Video",
      "materialType": "video",
      "fileUrl": "https://...",
      "durationMinutes": 45,
      "isDownloadable": true,
      "completed": false
    }
  ]
}
```

---

### POST `/api/student/assignments/[assignmentId]/submit`
Submit assignment

**Multipart Form:**
- `submissionText`: string (optional)
- `files`: File[] (optional)

---

### POST `/api/student/exams/[examId]/start`
Start exam attempt

**Response:**
```json
{
  "attemptId": "uuid",
  "questions": [
    {
      "id": "uuid",
      "questionText": "What is...",
      "questionType": "multiple_choice",
      "points": 2,
      "options": [
        { "id": "a", "text": "Option A" },
        { "id": "b", "text": "Option B" }
      ]
    }
  ],
  "durationMinutes": 60,
  "startTime": "2025-01-20T10:00:00Z",
  "endTime": "2025-01-20T11:00:00Z"
}
```

---

### POST `/api/student/exams/attempts/[attemptId]/answer`
Save exam answer

**Request Body:**
```json
{
  "questionId": "uuid",
  "answerText": "42",  // For text answers
  "selectedOptionId": "a"  // For MCQ
}
```

---

### POST `/api/student/exams/attempts/[attemptId]/submit`
Submit exam

**Response:**
```json
{
  "success": true,
  "attemptId": "uuid",
  "totalScore": 85.5,
  "percentage": 85.5,
  "passed": true,
  "showScoreImmediately": true
}
```

---

### GET `/api/student/certificates`
Get earned certificates

**Response:**
```json
{
  "certificates": [
    {
      "id": "uuid",
      "certificateCode": "CERT-20250120-ABC123",
      "courseTitle": "Web Development",
      "issueDate": "2025-01-20",
      "finalGrade": 92.5,
      "certificateUrl": "https://..."
    }
  ]
}
```

---

## Public Endpoints

### GET `/api/courses`
Browse public course catalog

**Query Params:**
- `institute` (slug or ID)
- `category`
- `search`
- `page`, `limit`

---

### GET `/api/courses/[id]`
Get public course details

---

### POST `/api/contact`
Submit contact form (promotional page)

**Request Body:**
```json
{
  "instituteId": "uuid",
  "fullName": "Visitor Name",
  "email": "visitor@example.com",
  "phone": "+1234567890",
  "subject": "Course Inquiry",
  "message": "I'm interested in..."
}
```

---

### POST `/api/newsletter/subscribe`
Subscribe to newsletter

**Request Body:**
```json
{
  "instituteId": "uuid",
  "email": "subscriber@example.com",
  "fullName": "John Doe"
}
```

---

### GET `/api/certificates/verify/[code]`
Verify certificate authenticity

**Response:**
```json
{
  "valid": true,
  "certificate": {
    "studentName": "John Doe",
    "courseTitle": "Web Development",
    "instituteName": "ABC Institute",
    "issueDate": "2025-01-20",
    "finalGrade": 92.5
  }
}
```

---

## Payment Webhook

### POST `/api/webhooks/stripe`
Stripe payment webhook

**Headers:**
- `stripe-signature`: Webhook signature

**Body:** Stripe event object

**Handles events:**
- `payment_intent.succeeded`
- `payment_intent.failed`
- `charge.refunded`

---

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Email is required",
    "details": {
      "field": "email"
    }
  }
}
```

### Error Codes

- `VALIDATION_ERROR` - Invalid input
- `UNAUTHORIZED` - Not authenticated
- `FORBIDDEN` - Not authorized for this resource
- `NOT_FOUND` - Resource not found
- `CONFLICT` - Resource already exists
- `INTERNAL_ERROR` - Server error

---

## Rate Limiting

All API endpoints are rate-limited:

- `/api/auth/login`: 5 requests per 15 minutes
- `/api/auth/register`: 3 requests per hour
- All other endpoints: 100 requests per minute

Rate limit headers included in response:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642684800
```

---

## Pagination

List endpoints support pagination:

**Query Params:**
- `page` (default: 1)
- `limit` (default: 20, max: 100)

**Response includes:**
```json
{
  "data": [...],
  "pagination": {
    "total": 500,
    "page": 1,
    "limit": 20,
    "pages": 25
  }
}
```

---

## WebSocket Events (Optional Future Enhancement)

Real-time features using Socket.io:

- `exam:update` - Live exam timer
- `message:new` - New message notification
- `grade:updated` - Grade posted notification
- `payment:success` - Payment confirmation

---

This API documentation provides a comprehensive guide to all available endpoints in the Classera platform.
