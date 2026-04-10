# Classera Platform - Navigation Structure & User Interfaces

## Overview

The Classera platform has **4 primary user interfaces**, each with distinct navigation and access permissions based on user roles.

---

## 1. Super Admin Dashboard

**Access**: Platform administrators only  
**URL Pattern**: `/super-admin/*`

### Main Navigation

```
Super Admin Dashboard
├── Overview
│   ├── Platform Statistics
│   ├── Active Institutes Count
│   ├── Total Users
│   ├── Revenue Summary
│   └── System Health
│
├── Institutes Management
│   ├── All Institutes (list)
│   ├── Create New Institute
│   ├── Institute Details
│   │   ├── Basic Information
│   │   ├── Subscription Details
│   │   ├── Managers
│   │   └── Statistics
│   ├── Suspend/Activate Institute
│   └── Delete Institute
│
├── Subscriptions
│   ├── Active Subscriptions
│   ├── Expiring Soon
│   ├── Subscription Plans
│   ├── Renewal Management
│   └── Billing History
│
├── Platform Analytics
│   ├── User Growth
│   ├── Revenue Trends
│   ├── Course Statistics
│   └── Engagement Metrics
│
├── Audit Logs
│   ├── View All Logs
│   ├── Filter by Institute
│   ├── Filter by User
│   └── Export Logs
│
└── Settings
    ├── Platform Configuration
    ├── Email Templates
    ├── Payment Gateways
    └── Super Admin Accounts
```

### Key Pages

| Page | Route | Description |
|------|-------|-------------|
| Dashboard | `/super-admin` | Overview and statistics |
| Institutes List | `/super-admin/institutes` | All institutes |
| Create Institute | `/super-admin/institutes/new` | New institute form |
| Institute Details | `/super-admin/institutes/[id]` | Institute management |
| Subscriptions | `/super-admin/subscriptions` | Subscription management |
| Audit Logs | `/super-admin/audit-logs` | System audit trail |

---

## 2. Institute Manager Dashboard

**Access**: Institute managers  
**URL Pattern**: `/institute/*` or `/[institute-slug]/*`

### Main Navigation

```
Institute Dashboard
├── Overview
│   ├── Institute Statistics
│   ├── Active Students
│   ├── Active Courses
│   └── Revenue Summary
│
├── Students
│   ├── All Students (list/table/cards)
│   ├── Add Student
│   ├── Registration Requests
│   ├── Student Profile
│   │   ├── Personal Information
│   │   ├── Enrolled Courses
│   │   ├── Payment History
│   │   ├── Certificates
│   │   └── Performance
│   └── Import Students (CSV)
│
├── Teachers
│   ├── All Teachers
│   ├── Add Teacher
│   ├── Teacher Profile
│   │   ├── Personal Information
│   │   ├── Assigned Courses
│   │   ├── Salary Information
│   │   └── Performance
│   └── Attendance
│
├── Courses
│   ├── All Courses
│   ├── Create Course
│   ├── Course Details
│   │   ├── Basic Info
│   │   ├── Curriculum
│   │   ├── Materials
│   │   ├── Enrolled Students
│   │   ├── Assignments
│   │   ├── Exams
│   │   └── Settings
│   └── Categories
│
├── Exams
│   ├── All Exams
│   ├── Create Exam
│   ├── Exam Details
│   │   ├── Questions
│   │   ├── Student Attempts
│   │   ├── Results
│   │   └── Statistics
│   └── Question Bank
│
├── Accounting
│   ├── Dashboard
│   ├── Transactions
│   │   ├── Income
│   │   ├── Expenses
│   │   └── Add Transaction
│   ├── Teacher Salaries
│   │   ├── Process Monthly Salaries
│   │   ├── Salary History
│   │   └── Pending Payments
│   ├── Student Payments
│   │   ├── Received Payments
│   │   ├── Pending Payments
│   │   └── Payment Reports
│   ├── Invoices
│   │   ├── All Invoices
│   │   ├── Create Invoice
│   │   └── Unpaid Invoices
│   ├── Budgets
│   └── Reports
│       ├── Monthly Reports
│       ├── Quarterly Reports
│       └── Annual Reports
│
├── Resources
│   ├── Resource Library
│   ├── Upload Resource
│   ├── Categories
│   └── Access Logs
│
├── Marketing
│   ├── Promotional Pages
│   │   ├── All Pages
│   │   ├── Create Page
│   │   └── Page Editor
│   ├── Blog
│   │   ├── All Posts
│   │   ├── Write Post
│   │   └── Categories
│   ├── Testimonials
│   │   ├── All Testimonials
│   │   ├── Pending Approval
│   │   └── Add Testimonial
│   ├── Contact Submissions
│   └── Newsletter
│       ├── Subscribers
│       └── Send Newsletter
│
├── Certificates
│   ├── Issued Certificates
│   ├── Generate Certificate
│   ├── Templates
│   └── Verification
│
├── Reports & Analytics
│   ├── Student Analytics
│   ├── Course Performance
│   ├── Financial Reports
│   ├── Enrollment Trends
│   └── Export Data
│
└── Settings
    ├── Institute Profile
    ├── Branding
    ├── Managers
    ├── Email Settings
    └── Subscription Status
```

### Key API Endpoints for Managers

| Action | Method | Endpoint | Description |
|--------|--------|----------|-------------|
| Get Students | GET | `/api/institutes/[id]/students` | List all students |
| Create Student | POST | `/api/institutes/[id]/students` | Add new student |
| Get Courses | GET | `/api/institutes/[id]/courses` | List all courses |
| Create Course | POST | `/api/institutes/[id]/courses` | Create new course |
| Get Transactions | GET | `/api/institutes/[id]/accounting/transactions` | Financial transactions |
| Process Salaries | POST | `/api/institutes/[id]/accounting/salaries/process` | Monthly salary processing |

---

## 3. Teacher Portal

**Access**: Teachers  
**URL Pattern**: `/teacher/*`

### Main Navigation

```
Teacher Portal
├── Dashboard
│   ├── My Courses
│   ├── Upcoming Classes
│   ├── Pending Tasks
│   └── Statistics
│
├── My Courses
│   ├── Active Courses
│   ├── Course Details
│   │   ├── Curriculum
│   │   ├── Students List
│   │   ├── Attendance Tracker
│   │   ├── Materials
│   │   ├── Assignments
│   │   ├── Exams
│   │   └── Grades
│   └── Archived Courses
│
├── Materials
│   ├── My Uploads
│   ├── Upload Material
│   │   ├── Video
│   │   ├── PDF
│   │   ├── Slides
│   │   └── Other
│   └── Shared Resources
│
├── Assignments
│   ├── All Assignments
│   ├── Create Assignment
│   ├── Pending Submissions
│   │   ├── Grade Submission
│   │   ├── Provide Feedback
│   │   └── Return to Student
│   └── Graded Assignments
│
├── Exams
│   ├── My Exams
│   ├── Create Exam
│   │   ├── Exam Details
│   │   ├── Add Questions
│   │   └── Settings
│   ├── Grade Exams
│   │   ├── Essay Questions
│   │   ├── Short Answers
│   │   └── Manual Grading
│   └── Results
│
├── Students
│   ├── My Students
│   ├── Student Profile
│   │   ├── Performance
│   │   ├── Attendance
│   │   └── Contact
│   ├── Attendance Management
│   └── Progress Tracking
│
├── Resource Library
│   ├── Browse Resources
│   ├── Download Materials
│   └── Favorites
│
├── My Profile
│   ├── Personal Information
│   ├── My Courses History
│   ├── Salary Information (view only)
│   └── Change Password
│
└── Support
    ├── Help Center
    ├── Contact Admin
    └── Report Issue
```

### Key Features for Teachers

- **Grade Management**: Bulk grading, grade export
- **Attendance**: Mark attendance, view reports
- **Communication**: Message students (if enabled)
- **Calendar**: Class schedule, exam dates
- **Analytics**: Student performance insights

---

## 4. Student Portal

**Access**: Students  
**URL Pattern**: `/student/*`

### Main Navigation

```
Student Portal
├── Dashboard
│   ├── My Courses (cards)
│   ├── Upcoming Exams
│   ├── Recent Assignments
│   └── Overall Progress
│
├── My Courses
│   ├── Enrolled Courses
│   ├── Course View
│   │   ├── Course Info
│   │   ├── Curriculum & Modules
│   │   ├── Materials
│   │   │   ├── Videos
│   │   │   ├── PDFs
│   │   │   ├── Slides
│   │   │   └── Downloads
│   │   ├── Assignments
│   │   │   ├── Pending
│   │   │   ├── Submit Assignment
│   │   │   ├── Submitted
│   │   │   └── Graded
│   │   ├── Exams
│   │   │   ├── Upcoming
│   │   │   ├── Take Exam
│   │   │   ├── Results
│   │   │   └── Review (if allowed)
│   │   ├── Grades
│   │   └── Teacher Info
│   ├── Available Courses (browse & enroll)
│   └── Completed Courses
│
├── Assignments
│   ├── Pending Assignments
│   ├── Submit Assignment
│   ├── Submitted Assignments
│   └── Graded Assignments
│
├── Exams
│   ├── Upcoming Exams
│   ├── Take Exam
│   │   ├── Instructions
│   │   ├── Questions
│   │   ├── Timer
│   │   └── Submit
│   ├── Exam History
│   └── Results
│
├── Grades & Progress
│   ├── Current Grades
│   ├── Course Progress
│   ├── GPA
│   └── Transcripts
│
├── Certificates
│   ├── Earned Certificates
│   ├── Download Certificate
│   └── Verify Certificate
│
├── Payments
│   ├── Payment History
│   ├── Pending Payments
│   ├── Make Payment
│   └── Invoices
│
├── Resource Library
│   ├── Browse Resources
│   ├── My Downloads
│   └── Search
│
├── My Profile
│   ├── Personal Information
│   ├── Edit Profile
│   ├── Change Password
│   └── Preferences
│
└── Support
    ├── Help Center
    ├── Contact Institute
    └── FAQs
```

### Student Journey Map

```
1. Registration
   ↓
2. Browse Courses
   ↓
3. Enroll (+ Payment if required)
   ↓
4. Access Materials
   ↓
5. Submit Assignments
   ↓
6. Take Exams
   ↓
7. View Grades
   ↓
8. Earn Certificate
```

---

## 5. Public Promotional Pages

**Access**: Anyone (unauthenticated)  
**URL Pattern**: `/[institute-slug]` or `/promo/[slug]`

### Page Structure

```
Promotional Page
├── Hero Section
│   ├── Institute Logo
│   ├── Tagline
│   ├── Hero Image/Video
│   └── CTA Buttons (Register, Browse Courses)
│
├── About Section
│   └── Institute Description
│
├── Featured Courses
│   ├── Course Cards
│   │   ├── Title
│   │   ├── Description
│   │   ├── Price
│   │   └── Enroll Button
│   └── View All Courses
│
├── Teachers Section (optional)
│   └── Featured Teachers
│
├── Testimonials
│   ├── Student Reviews
│   └── Ratings
│
├── Blog/News
│   └── Latest Posts
│
├── Contact Form
│   ├── Name
│   ├── Email
│   ├── Message
│   └── Submit
│
├── Newsletter Signup
│
└── Footer
    ├── Contact Info
    ├── Social Links
    └── Links
```

---

## Navigation Patterns

### Breadcrumbs
All pages implement breadcrumb navigation:
```
Home > Courses > Web Development > Module 1 > Lesson 3
```

### Sidebar Navigation
- **Fixed sidebar** for main sections
- **Collapsible** on mobile
- **Active state** highlighting

### Top Bar
```
[Logo] [Institute Name] | [User Avatar] [Notifications] [Settings]
```

### Mobile Navigation
- **Hamburger menu** on mobile
- **Bottom navigation bar** for key actions
- **Swipe gestures** for course materials

---

## Linking Strategy & URLs

### URL Structure

#### Super Admin
```
/super-admin
/super-admin/institutes
/super-admin/institutes/[institute-id]
/super-admin/subscriptions
/super-admin/audit-logs
```

#### Institute (Slug-based)
```
/[institute-slug]/dashboard
/[institute-slug]/students
/[institute-slug]/students/[student-id]
/[institute-slug]/courses
/[institute-slug]/courses/[course-id]
/[institute-slug]/accounting/transactions
```

#### Teacher
```
/teacher/dashboard
/teacher/courses
/teacher/courses/[course-id]
/teacher/assignments
/teacher/exams/[exam-id]/grade
```

#### Student
```
/student/dashboard
/student/courses
/student/courses/[course-id]
/student/courses/[course-id]/materials
/student/exams/[exam-id]/take
```

#### Public
```
/[institute-slug]  (promotional page)
/[institute-slug]/courses  (public course catalog)
/[institute-slug]/blog/[post-slug]
/register
/login
```

### Deep Linking Examples

- Student accessing specific course material:  
  `/student/courses/uuid-123/materials/uuid-456`

- Teacher grading specific submission:  
  `/teacher/assignments/uuid-789/submissions/uuid-012/grade`

- Manager viewing specific transaction:  
  `/[institute-slug]/accounting/transactions/uuid-345`

---

## Authentication & Authorization

### Protected Routes

| Route Pattern | Required Role | Redirect if Unauthorized |
|---------------|---------------|--------------------------|
| `/super-admin/*` | super_admin | `/login` |
| `/[slug]/dashboard` | institute_manager | `/login` |
| `/teacher/*` | teacher | `/login` |
| `/student/*` | student | `/login` |

### Role-based Redirects After Login

```javascript
if (user.type === 'super_admin') → '/super-admin'
if (user.type === 'institute_manager') → '/[institute-slug]/dashboard'
if (user.type === 'teacher') → '/teacher/dashboard'
if (user.type === 'student') → '/student/dashboard'
```

---

## API Endpoint Structure

### RESTful API Pattern

```
/api/institutes/[id]/students
/api/institutes/[id]/courses
/api/institutes/[id]/accounting/transactions
/api/teacher/courses
/api/student/enrollments
/api/exams/[id]/attempts
/api/certificates/verify/[code]
```

### GraphQL Alternative (Optional)

```graphql
query {
  institute(id: "uuid") {
    students {
      edges {
        node {
          id
          fullName
          enrollments {
            course {
              title
            }
          }
        }
      }
    }
  }
}
```

---

## Next Steps

1. **Create wireframes** for each dashboard
2. **Implement middleware** for role-based access control
3. **Set up Next.js layouts** for each user type
4. **Create reusable components** for common UI elements
5. **Implement breadcrumbs and navigation** components
