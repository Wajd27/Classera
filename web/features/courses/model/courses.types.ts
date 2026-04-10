export type CourseRow = {
    id: string;
    title: string;
    code: string | null;
    status: string | null;
    institutes?: { name: string };
    teachers?: { users: { full_name: string | null } | null } | null;
};

export type Enrollment = {
    id: string;
    enrollment_status: string | null;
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
