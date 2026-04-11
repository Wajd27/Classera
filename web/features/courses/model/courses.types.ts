export type CourseRow = {
    id: string;
    title: string;
    code: string | null;
    status: string | null;
    institutes?: { name: string };
    teachers?: { users: { full_name: string | null } | null } | null;
    /** Active enrollments (excludes dropped / failed / suspended) when `enrollment_counts=1` was used. */
    enrollment_count?: number;
};

export type Enrollment = {
    id: string;
    enrollment_status: string | null;
    current_grade?: unknown;
    final_grade?: unknown;
    letter_grade?: string | null;
    students: {
        users_students_user_idTousers: { full_name: string; email: string } | null;
    };
};

export type CourseDetail = {
    id: string;
    title: string;
    code: string | null;
    description: string | null;
    status: string | null;
    start_date: string | null;
    end_date: string | null;
    current_enrollment: number | null;
    institutes?: { name: string };
    teachers?: { users: { full_name: string | null } | null } | null;
    course_enrollments: Enrollment[];
};

export type CourseSessionRow = {
    id: string;
    title: string;
    scheduled_date: string;
    start_time: string;
    end_time: string;
    status: string | null;
    session_type: string;
};

/** Row from `GET /api/institute/teachers` — `id` is `teachers.id` (use for `courses.teacher_id`). */
export type TeacherOptionRow = {
    id: string;
    user_id: string;
    full_name: string;
    email: string;
};

export type CourseMaterialRow = {
    id: string;
    title: string;
    material_type: string;
    file_url: string;
    file_name: string | null;
    mime_type: string | null;
    created_at?: string | null;
    users?: { full_name: string | null } | null;
};
