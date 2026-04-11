import type { Prisma, exam_questions, exams } from "@prisma/client";

export type PublicExamQuestion = Omit<
    exam_questions,
    "correct_answer" | "answer_key"
> & {
    correct_answer?: never;
    answer_key?: never;
};

/** Remove correctness hints from MCQ option payloads (student-safe preview / attempt). */
function stripSensitiveFieldsFromOptionsJson(raw: unknown): unknown {
    if (raw == null) return raw;
    if (!Array.isArray(raw)) return raw;
    return raw.map((item) => {
        if (item && typeof item === "object" && !Array.isArray(item)) {
            const o = { ...(item as Record<string, unknown>) };
            delete o.is_correct;
            delete o.correct;
            return o;
        }
        return item;
    });
}

export function sanitizeExamQuestionForStudent(q: exam_questions): PublicExamQuestion {
    const { correct_answer: _c, answer_key: _a, ...rest } = q;
    return {
        ...rest,
        options: stripSensitiveFieldsFromOptionsJson(rest.options) as (typeof rest)["options"],
    };
}

export async function getStudentIdForUser(
    tx: Prisma.TransactionClient,
    userId: string
): Promise<string | null> {
    const row = await tx.students.findFirst({
        where: { user_id: userId, is_active: true },
        select: { id: true },
        orderBy: { created_at: "asc" },
    });
    return row?.id ?? null;
}

export function examIsOpenForAttempt(exam: exams, now: Date): boolean {
    if (exam.available_from && now < exam.available_from) {
        return false;
    }
    if (exam.available_until && now > exam.available_until) {
        return false;
    }
    return true;
}

/** Auto-score MCQ / true_false; short_answer & essay need manual grading (status stays submitted). */
export function scoreAttemptAgainstQuestions(
    questions: exam_questions[],
    answers: Map<string, { selected_option_id: string | null; answer_text: string | null }>
): { total: number; max: number } {
    let earned = 0;
    let max = 0;

    for (const q of questions) {
        const pts = Number(q.points ?? 1);
        max += pts;
        const a = answers.get(q.id);
        if (!a) continue;

        if (q.question_type === "multiple_choice" || q.question_type === "true_false") {
            const sel = a.selected_option_id?.trim() ?? "";
            const correct = (q.correct_answer ?? "").trim();
            if (sel.length > 0 && correct.length > 0 && sel === correct) {
                earned += pts;
            }
        }
    }

    return { total: earned, max };
}
