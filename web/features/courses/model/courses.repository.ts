import { apiErrorMessage } from "@/features/shared/model/api-error";
import { listUsers } from "@/features/users/model/users.repository";
import type { UserRow } from "@/features/users/model/users.types";
import type { CourseDetail, CourseRow, CourseSessionRow } from "./courses.types";

export async function listCourses(page = 1, limit = 200): Promise<CourseRow[]> {
    const res = await fetch(`/api/courses?page=${page}&limit=${limit}`);
    const json = await res.json();
    return (json.data ?? []) as CourseRow[];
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

export async function listTeachers(): Promise<UserRow[]> {
    const all = await listUsers(1, 200);
    return all.filter((u) => u.user_type === "teacher");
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
