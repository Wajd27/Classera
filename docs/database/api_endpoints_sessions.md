# Session Management API Endpoints

## Base URL
```
/api/sessions
```

---

## 📅 Session Schedule Management

### List Sessions for a Course
```
GET /api/courses/:courseId/sessions
```

**Query Parameters:**
- `status` - Filter by status (scheduled, completed, cancelled)
- `type` - Filter by type (physical, virtual, hybrid)
- `from_date` - Start date filter
- `to_date` - End date filter

**Response:**
```json
{
  "sessions": [
    {
      "id": "uuid",
      "session_number": 1,
      "title": "Introduction to React",
      "session_type": "virtual",
      "scheduled_date": "2025-02-01",
      "start_time": "10:00",
      "end_time": "12:00",
      "duration_minutes": 120,
      "meeting_url": "https://zoom.us/j/123456789",
      "meeting_platform": "zoom",
      "location_name": null,
      "status": "scheduled",
      "instructor": {
        "id": "uuid",
        "name": "Dr. Khalid Hassan"
      },
      "attendees_count": 0,
      "requirements_count": 3
    }
  ]
}
```

---

### Create New Session
```
POST /api/courses/:courseId/sessions
```

**Request Body:**
```json
{
  "session_number": 1,
  "title": "Introduction to Web Development",
  "description": "Learn HTML, CSS, and JavaScript basics",
  "session_type": "virtual",
  "scheduled_date": "2025-02-01",
  "start_time": "10:00",
  "end_time": "12:00",
  "instructor_id": "teacher-uuid",
  
  // For virtual sessions
  "meeting_url": "https://zoom.us/j/123456789",
  "meeting_id": "123456789",
  "meeting_password": "abc123",
  "meeting_platform": "zoom",
  "recording_enabled": true,
  
  // For physical sessions
  "location_name": "Room 101",
  "building": "Main Building",
  "room_number": "101",
  "capacity": 30,
  
  // Optional
  "topics": ["HTML", "CSS", "JavaScript"],
  "materials_urls": ["/slides/session1.pdf"],
  "attendance_required": true,
  "is_mandatory": true
}
```

---

### Update Session
```
PUT /api/sessions/:sessionId
```

---

### Cancel Session
```
POST /api/sessions/:sessionId/cancel
```

**Request Body:**
```json
{
  "cancelled_reason": "Instructor unavailable",
  "send_notifications": true
}
```

---

### Postpone Session
```
POST /api/sessions/:sessionId/postpone
```

**Request Body:**
```json
{
  "new_date": "2025-02-05",
  "new_start_time": "14:00",
  "postponed_reason": "Conflicting event",
  "send_notifications": true
}
```

---

## 📋 Session Requirements

### List Requirements
```
GET /api/sessions/:sessionId/requirements
```

**Response:**
```json
{
  "requirements": [
    {
      "id": "uuid",
      "requirement_type": "software",
      "title": "Zoom Client",
      "description": "Latest version of Zoom desktop app",
      "is_mandatory": true,
      "software_name": "Zoom",
      "software_version": "5.0+",
      "download_url": "https://zoom.us/download",
      "supported_platforms": ["windows", "mac", "linux"],
      "student_status": {
        "is_completed": false,
        "verification_submitted": false
      }
    },
    {
      "id": "uuid",
      "requirement_type": "equipment",
      "title": "Laptop with Camera",
      "description": "Laptop with working webcam and microphone",
      "is_mandatory": true,
      "equipment_name": "Laptop",
      "specifications": "Min 8GB RAM, webcam, microphone"
    }
  ]
}
```

---

### Add Requirement
```
POST /api/sessions/:sessionId/requirements
```

**Request Body:**
```json
{
  "requirement_type": "software",
  "title": "Visual Studio Code",
  "description": "Code editor for development",
  "is_mandatory": false,
  "software_name": "VS Code",
  "download_url": "https://code.visualstudio.com/",
  "installation_guide_url": "https://...",
  "supported_platforms": ["windows", "mac", "linux"]
}
```

---

## ✅ Student Preparations

### Get Student Preparation Status
```
GET /api/sessions/:sessionId/my-preparation
```

**Response:**
```json
{
  "session": {
    "id": "uuid",
    "title": "Introduction to React",
    "scheduled_date": "2025-02-01"
  },
  "status": {
    "total_requirements": 5,
    "completed_requirements": 3,
    "completion_percentage": 60,
    "mandatory_incomplete": 1,
    "is_ready": false
  },
  "preparations": [
    {
      "requirement_id": "uuid",
      "requirement_title": "Zoom Client",
      "is_mandatory": true,
      "is_completed": true,
      "completed_at": "2025-01-25T10:30:00Z",
      "verification_submitted": true,
      "verification_approved": true
    },
    {
      "requirement_id": "uuid",
      "requirement_title": "Node.js Installed",
      "is_mandatory": true,
      "is_completed": false,
      "has_issues": false
    }
  ]
}
```

---

### Mark Requirement as Completed
```
POST /api/preparations/:preparationId/complete
```

**Request Body:**
```json
{
  "verification_files": ["https://...screenshot.png"],
  "verification_notes": "Installed and tested successfully"
}
```

---

### Request Help
```
POST /api/preparations/:preparationId/request-help
```

**Request Body:**
```json
{
  "issue_description": "Having trouble installing on Mac M1"
}
```

---

## 📊 Attendance Integration

### Mark Attendance for Session
```
POST /api/sessions/:sessionId/attendance
```

**Request Body:**
```json
{
  "attendances": [
    {
      "student_id": "uuid",
      "status": "present",
      "check_in_time": "10:05"
    },
    {
      "student_id": "uuid",
      "status": "late",
      "check_in_time": "10:20"
    }
  ]
}
```

---

### Get Session Attendance Report
```
GET /api/sessions/:sessionId/attendance
```

**Response:**
```json
{
  "session": {
    "id": "uuid",
    "title": "Introduction to React",
    "scheduled_date": "2025-02-01"
  },
  "stats": {
    "total_enrolled": 25,
    "present": 20,
    "late": 3,
    "absent": 2,
    "excused": 0,
    "attendance_rate": 92
  },
  "attendances": [
    {
      "student_id": "uuid",
      "student_name": "Mohammed Ahmed",
      "status": "present",
      "check_in_time": "10:05"
    }
  ]
}
```

---

## 🔔 Notifications

### Send Session Reminders
```
POST /api/sessions/:sessionId/send-reminders
```

**Request Body:**
```json
{
  "hours_before": 24,
  "include_preparation_status": true
}
```

---

## 📈 Analytics

### Session Completion Statistics
```
GET /api/courses/:courseId/sessions/statistics
```

**Response:**
```json
{
  "total_sessions": 12,
  "completed_sessions": 8,
  "upcoming_sessions": 4,
  "cancelled_sessions": 0,
  "average_attendance_rate": 89.5,
  "average_preparation_rate": 75.2
}
```

---

## 🔐 Permissions

| Endpoint | Student | Teacher | Manager | Super Admin |
|----------|---------|---------|---------|-------------|
| View sessions | Enrolled courses only | Their courses | Institute | All |
| Create session | ❌ | Their courses | ✅ | ✅ |
| Edit session | ❌ | Their courses | ✅ | ✅ |
| Cancel session | ❌ | Their courses | ✅ | ✅ |
| Add requirements | ❌ | Their courses | ✅ | ✅ |
| View preparations | Own only | Their students | Institute | All |
| Mark attendance | ❌ | Their courses | ✅ | ✅ |

---

## Error Codes

- `SESSION_NOT_FOUND` - Session ID doesn't exist
- `SESSION_PAST` - Cannot modify past sessions
- `SESSION_CANCELLED` - Session is cancelled
- `REQUIREMENT_INCOMPLETE` - Mandatory requirements not met
- `CONFLICTING_SCHEDULE` - Session time conflicts with another
- `CAPACITY_EXCEEDED` - Room/virtual meeting capacity exceeded
- `PREPARATION_NOT_VERIFIED` - Student preparation needs verification
