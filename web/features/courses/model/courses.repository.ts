import { apiErrorMessage } from "@/features/shared/model/api-error";
import type {
    CourseDetail,
    CourseMaterialRow,
    CourseRow,
    CourseSessionRow,
    TeacherOptionRow,
} from "./courses.types";

export type CoursesListScope = "manager" | "teacher" | "student";

export async function listCourses(
    page = 1,
    limit = 200,
    scope: CoursesListScope = "manager",
    options?: { enrollmentCounts?: boolean }
): Promise<CourseRow[]> {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });
    if (scope === "teacher") {
        params.set("teacher_self", "1");
    }
    if (scope === "student") {
        params.set("enrolled", "1");
    }
    if (options?.enrollmentCounts) {
        params.set("enrollment_counts", "1");
    }
    const res = await fetch(`/api/courses?${params}`);
    const json = await res.json();
    const raw = (json.data ?? []) as (CourseRow & {
        _count?: { course_enrollments?: number };
    })[];
    return raw.map((row) => {
        const { _count, ...rest } = row;
        const n = _count?.course_enrollments;
        return n !== undefined ? { ...rest, enrollment_count: n } : rest;
    });
}

export async function getCourseById(id: string): Promise<CourseDetail | null> {
    const res = await fetch(`/api/courses/${id}`);
    const json = await res.json();
    return (json.data ?? null) as CourseDetail | null;
}

export async function listSessionsForCourse(courseId: string, limit = 100): Promise<CourseSessionRow[]> {
    const res = await fetch(`/api/sessions?course_id=${courseId}&limit=${limit}`);
    const json = await res.json();
    return (json.data ?? []) as CourseSessionRow[];
}

export type ListTeachersResult = {
    teachers: TeacherOptionRow[];
    /** Set when the API failed (e.g. no institute on the session); avoids silent empty dropdown. */
    error: string | null;
};

export async function listTeachers(): Promise<ListTeachersResult> {
    const res = await fetch("/api/institute/teachers");
    const json = await res.json();
    if (!res.ok) {
        return {
            teachers: [],
            error: apiErrorMessage(
                json,
                res.status === 403
                    ? "No institute is linked to this account. Sign out and sign in again, or contact support."
                    : "Could not load teachers."
            ),
        };
    }
    return { teachers: (json.data ?? []) as TeacherOptionRow[], error: null };
}

export type EnrollmentCandidateRow = {
    id: string;
    full_name: string;
    email: string;
};

export async function listEnrollmentCandidates(courseId: string): Promise<EnrollmentCandidateRow[]> {
    const res = await fetch(`/api/courses/${courseId}/enrollments?candidates=1`);
    const json = await res.json();
    if (!res.ok) {
        return [];
    }
    return (json.data ?? []) as EnrollmentCandidateRow[];
}

export async function enrollStudentInCourse(courseId: string, studentId: string) {
    const res = await fetch(`/api/courses/${courseId}/enrollments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id: studentId }),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not enroll student") };
    }
    return { ok: true as const };
}

export async function removeCourseEnrollment(courseId: string, enrollmentId: string) {
    const res = await fetch(`/api/courses/${courseId}/enrollments/${enrollmentId}`, {
        method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not remove enrollment") };
    }
    return { ok: true as const };
}

export async function patchEnrollmentGrades(
    courseId: string,
    enrollmentId: string,
    body: {
        current_grade?: number | null;
        final_grade?: number | null;
        letter_grade?: string | null;
    }
) {
    const res = await fetch(`/api/courses/${courseId}/enrollments/${enrollmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not save grades") };
    }
    return { ok: true as const };
}

export async function listCourseMaterials(courseId: string): Promise<CourseMaterialRow[]> {
    const res = await fetch(`/api/courses/${courseId}/materials`, { credentials: "include" });
    const json = await res.json();
    if (!res.ok) {
        return [];
    }
    return (json.data ?? []) as CourseMaterialRow[];
}

export async function uploadCourseMaterial(courseId: string, form: FormData) {
    const res = await fetch(`/api/courses/${courseId}/materials`, {
        method: "POST",
        body: form,
        credentials: "include",
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Upload failed") };
    }
    return { ok: true as const };
}

export async function deleteCourseMaterial(courseId: string, materialId: string) {
    const res = await fetch(`/api/courses/${courseId}/materials/${materialId}`, {
        method: "DELETE",
        credentials: "include",
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not delete material") };
    }
    return { ok: true as const };
}

export async function createCourse(body: Record<string, unknown>) {
    const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Failed to create course") };
    }
    const created = json.data?.course ?? json.data;
    const id = created?.id as string | undefined;
    return { ok: true as const, courseId: id };
}
