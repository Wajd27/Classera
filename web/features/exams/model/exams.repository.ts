import { apiErrorMessage } from "@/features/shared/model/api-error";

/** Shape returned by GET /api/exams/:id (points serialized as numbers). */
export type ExamQuestionRow = {
    id: string;
    question_text: string;
    question_type: string;
    points?: unknown;
    order_index?: number | null;
    options?: unknown;
    correct_answer?: string | null;
    explanation?: string | null;
    is_active?: boolean | null;
};

/** Rows from GET /api/exams/:id/attempts for teachers and manager-like roles. */
export type StaffExamAttemptRow = {
    id: string;
    status?: string | null;
    attempt_number?: number | null;
    score?: unknown;
    submitted_at?: string | null;
    start_time?: string | null;
    students?: {
        users_students_user_idTousers?: {
            full_name?: string | null;
            email?: string | null;
        } | null;
    } | null;
};

export type ExamRow = {
    id: string;
    title: string;
    exam_date?: string | null;
    duration_minutes?: number | null;
    total_marks?: unknown;
    passing_marks?: unknown;
    status?: string | null;
    course_id?: string;
    description?: string | null;
    courses?: { title?: string | null; code?: string | null };
    exam_attempts?: { id: string }[];
    exam_questions?: ExamQuestionRow[];
};

export async function listExams(page = 1, limit = 50, courseId?: string): Promise<ExamRow[]> {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (courseId) params.set("course_id", courseId);
    const res = await fetch(`/api/exams?${params}`);
    const json = await res.json();
    return (json.data ?? []) as ExamRow[];
}

export async function getExamById(id: string): Promise<ExamRow | null> {
    const res = await fetch(`/api/exams/${id}`);
    const json = await res.json();
    if (!res.ok) {
        return null;
    }
    return (json.data ?? null) as ExamRow | null;
}

export async function createExam(body: Record<string, unknown>) {
    const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not create exam") };
    }
    return { ok: true as const };
}

export async function updateExam(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/exams/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not update exam") };
    }
    return { ok: true as const };
}

export async function deleteExam(id: string) {
    const res = await fetch(`/api/exams/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not delete exam") };
    }
    return { ok: true as const };
}

export async function listExamAttempts(examId: string): Promise<unknown[]> {
    const res = await fetch(`/api/exams/${examId}/attempts`, { credentials: "include" });
    const json = await res.json();
    if (!res.ok) {
        return [];
    }
    return (json.data ?? []) as unknown[];
}

export async function startExamAttempt(examId: string) {
    const res = await fetch(`/api/exams/${examId}/attempts`, {
        method: "POST",
        credentials: "include",
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not start attempt") };
    }
    return { ok: true as const, attempt: json.data?.attempt };
}

export async function getExamAttempt(examId: string, attemptId: string) {
    const res = await fetch(`/api/exams/${examId}/attempts/${attemptId}`, {
        credentials: "include",
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not load attempt") };
    }
    return { ok: true as const, data: json.data };
}

export async function patchExamAttempt(
    examId: string,
    attemptId: string,
    body: { action: "save" | "submit"; answers?: unknown[] }
) {
    const res = await fetch(`/api/exams/${examId}/attempts/${attemptId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not update attempt") };
    }
    return { ok: true as const, data: json.data };
}
