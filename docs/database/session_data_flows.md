# Session Management Data Flow

## Flow 1: Creating a Virtual Session (Zoom)

```mermaid
graph TD
    A[Teacher/Manager Creates Session] --> B[Fill Session Details]
    B --> C{Session Type?}
    C -->|Virtual| D[Enter Zoom URL & Credentials]
    C -->|Physical| E[Enter Location Details]
    C -->|Hybrid| F[Enter Both Details]
    
    D --> G[Add Topics & Materials]
    E --> G
    F --> G
    
    G --> H[Add Session Requirements]
    H --> I[Software: Zoom Client]
    H --> J[Equipment: Laptop with Mic/Cam]
    H --> K[Materials: Textbook Chapter 3]
    
    I --> L[Save Session]
    J --> L
    K --> L
    
    L --> M[Notify Enrolled Students]
    M --> N[Send Preparation Checklist]
```

---

## Flow 2: Student Preparation Process

```mermaid
graph TD
    A[Student Receives Session Notification] --> B[View Session Details]
    B --> C[Check Requirements List]
    
    C --> D{Zoom Installed?}
    D -->|No| E[Download & Install Zoom]
    D -->|Yes| F[Mark as Complete]
    
    E --> G[Upload Screenshot]
    G --> H[Submit Verification]
    H --> I[Teacher Reviews]
    I -->|Approve| F
    I -->|Reject| E
    
    C --> J{Laptop Ready?}
    J -->|No| K[Request Help]
    J -->|Yes| L[Mark as Complete]
    
    K --> M[Manager/Teacher Provides Help]
    M --> L
    
    F --> N{All Required Items Complete?}
    L --> N
    
    N -->|Yes| O[Student is Ready ✓]
    N -->|No| P[Show Incomplete Items]
    
    O --> Q[Receive Session Reminders]
```

---

## Flow 3: Session Day - Virtual Attendance

```mermaid
graph TD
    A[Session Start Time] --> B[Send Reminder 1 Hour Before]
    B --> C[Students Join Zoom Meeting]
    
    C --> D{Join Time?}
    D -->|On Time| E[Mark as Present]
    D -->|Within 15 min| F[Mark as Late]
    D -->|After 15 min| G[Mark as Absent]
    
    E --> H[Teacher Conducts Session]
    F --> H
    G --> I[Send Absence Notification]
    
    H --> J{Recording Enabled?}
    J -->|Yes| K[Start Recording]
    J -->|No| L[Continue Without Recording]
    
    K --> M[Session Ends]
    L --> M
    
    M --> N[Stop Recording]
    N --> O[Upload Recording URL]
    O --> P[Update Session Status: Completed]
    
    P --> Q[Calculate Attendance Stats]
    Q --> R[Send Session Summary to Students]
```

---

## Flow 4: Session Day - Physical Attendance

```mermaid
graph TD
    A[Students Arrive at Location] --> B{Arrival Time?}
    B -->|Before Start| C[Mark as Present]
    B -->|Within 15 min| D[Mark as Late]
    B -->|After 15 min| E[Mark as Absent]
    
    C --> F[Teacher Starts Session]
    D --> F
    E --> G[Student Submits Excuse]
    
    G --> H{Valid Excuse?}
    H -->|Yes| I[Mark as Excused]
    H -->|No| J[Remains Absent]
    
    I --> F
    J --> K[Send Warning Notification]
    
    F --> L[Session Ends]
    L --> M[Upload Session Notes]
    M --> N[Update Attendance Records]
    N --> O[Calculate Attendance Percentage]
```

---

## Flow 5: Multi-Session Course Management

```mermaid
graph TD
    A[Course Created] --> B[Define Total Sessions: 12]
    B --> C[Create Session Schedule]
    
    C --> D[Session 1-4: Virtual]
    C --> E[Session 5-8: Physical]
    C --> F[Session 9-12: Hybrid]
    
    D --> G[Set Different Requirements per Session]
    E --> G
    F --> G
    
    G --> H[Session 1: Requires Zoom]
    G --> I[Session 5: Requires Lab Access Card]
    G --> J[Session 9: Requires Both]
    
    H --> K[Students Prepare]
    I --> K
    J --> K
    
    K --> L[Track Completion]
    L --> M[Generate Progress Report]
    M --> N{All Sessions Complete?}
    
    N -->|Yes| O[Issue Certificate]
    N -->|No| P[Show Remaining Sessions]
```

---

## Flow 6: Requirement Verification Workflow

```mermaid
graph TD
    A[Student Completes Requirement] --> B[Upload Verification]
    B --> C[Screenshot/Photo/Certificate]
    
    C --> D[Submit to Teacher]
    D --> E[Teacher inbox]
    
    E --> F{Review Verification}
    F -->|Approved| G[Mark as Verified ✓]
    F -->|Needs Revision| H[Request More Info]
    F -->|Invalid| I[Reject]
    
   H --> J[Student Re-submits]
    I --> K[Send Feedback]
    
    J --> E
    K --> A
    
    G --> L{All Requirements Verified?}
    L -->|Yes| M[Student Ready Badge]
    L -->|No| N[Show Remaining Items]
```

---

## Flow 7: Session Cancellation/Postponement

```mermaid
graph TD
    A[Teacher/Manager Decides to Cancel] --> B{Reason?}
    B -->|Instructor Sick| C[Cancel Session]
    B -->|Schedule Conflict| D[Postpone Session]
    
    C --> E[Enter Cancellation Reason]
    D --> F[Select New Date & Time]
    
    E --> G[Update Session Status: Cancelled]
    F --> H[Update Session Details]
    
    G --> I[Notify All Students]
    H --> I
    
    I --> J{Postponed?}
    J -->|Yes| K[Send New Schedule]
    J -->|No| L[Send Cancellation Notice]
    
    K --> M[Update Calendar]
    L --> N[Offer Makeup Options]
```

---

## Integration Points

### With Attendance System
- Links `attendance.session_number` to `course_sessions.session_number`
- Supports multiple sessions per day
- Tracks check-in/check-out times

### With Notifications
- Reminder 24h before session
- Preparation incomplete alerts
- Session cancellation notices
- Recording available notifications

### With Messages
- Students can message instructor about requirements
- Help requests routing
- Q&A before sessions

### With File Uploads
- Verification screenshots
- Excuse documents
- Session recordings
- Presentation slides

---

## Key Metrics Tracked

1. **Session Completion Rate**: Completed / Total Scheduled
2. **Average Attendance Rate**: Present / Total Enrolled
3. **Preparation Readiness**: Students Ready / Total Enrolled
4. **On-Time Join Rate**: On-time Joins / Total Attendees
5. **Requirement Completion Time**: Days to Complete All Requirements
