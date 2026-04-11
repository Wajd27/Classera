import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { Prisma } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";
import { logger, serializeError } from "@/lib/logger";
import {
    getStudentIdForUser,
    sanitizeExamQuestionForStudent,
    scoreAttemptAgainstQuestions,
} from "@/lib/exam-attempt-helpers";
import { patchAttemptBodySchema } from "@/lib/validators/exam-attempt";
import { z } from "zod";
import { isManagerLike } from "@/lib/teacher-student-scope";
import { resolveInstituteScope } from "@/lib/institute-scope";

export const dynamic = "force-dynamic";

async function upsertAnswer(
    tx: Prisma.TransactionClient,
    attemptId: string,
    questionId: string,
    body: { selected_option_id?: string | null; answer_text?: string | null }
) {
    const existing = await tx.exam_answers.findFirst({
        where: { attempt_id: attemptId, question_id: questionId },
    });
    const data: Prisma.exam_answersUncheckedUpdateInput = {
        selected_option_id: body.selected_option_id ?? null,
        answer_text: body.answer_text ?? null,
        answered_at: new Date(),
        updated_at: new Date(),
    };
    if (existing) {
        return tx.exam_answers.update({
            where: { id: existing.id },
            data,
        });
    }
    return tx.exam_answers.create({
        data: {
            attempt_id: attemptId,
            question_id: questionId,
            selected_option_id: body.selected_option_id ?? null,
            answer_text: body.answer_text ?? null,
        },
    });
}

export async function GET(
    _req: Request,
    { params }: { params: { id: string; attemptId: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const { id: examId, attemptId } = params;
        const ut = user.user_type ?? "";

        const payload = await withRLSContext(user.id, user.user_type, async (tx) => {
            const attempt = await tx.exam_attempts.findFirst({
                where: { id: attemptId, exam_id: examId },
                include: {
                    exam_answers: true,
                    exams: {
                        include: {
                            exam_questions: {
                                where: { is_active: true },
                                orderBy: [{ order_index: "asc" }, { created_at: "asc" }],
                            },
                            courses: { select: { title: true, code: true } },
                        },
                    },
                },
            });

            if (!attempt) {
                return { error: "NOT_FOUND" as const };
            }

            if (ut === "student") {
                const sid = await getStudentIdForUser(tx, user.id);
                if (!sid || attempt.student_id !== sid) {
                    return { error: "NOT_FOUND" as const };
                }
                const questions = attempt.exams.exam_questions.map(sanitizeExamQuestionForStudent);
                return {
                    error: null,
                    data: {
                        attempt: {
                            id: attempt.id,
                            status: attempt.status,
                            attempt_number: attempt.attempt_number,
                            start_time: attempt.start_time,
                            end_time: attempt.end_time,
                            submitted_at: attempt.submitted_at,
                            total_score: attempt.total_score,
                            percentage: attempt.percentage,
                            passed: attempt.passed,
                        },
                        exam: {
                            id: attempt.exams.id,
                            title: attempt.exams.title,
                            duration_minutes: attempt.exams.duration_minutes,
                            total_marks: attempt.exams.total_marks,
                            passing_marks: attempt.exams.passing_marks,
                            show_correct_answers: attempt.exams.show_correct_answers,
                            show_score_immediately: attempt.exams.show_score_immediately,
                            course: attempt.exams.courses,
                        },
                        questions,
                        answers: attempt.exam_answers,
                    },
                };
            }

            if (ut === "teacher" || isManagerLike(ut)) {
                const scope = await resolveInstituteScope(tx, user);
                if (scope.kind === "none") {
                    return { error: "NOT_FOUND" as const };
                }
                const ok =
                    scope.kind === "all" ? true : scope.ids.includes(attempt.exams.institute_id);
                if (!ok) {
                    return { error: "NOT_FOUND" as const };
                }
                return {
                    error: null,
                    data: {
                        attempt: {
                            id: attempt.id,
                            student_id: attempt.student_id,
                            status: attempt.status,
                            attempt_number: attempt.attempt_number,
                            start_time: attempt.start_time,
                            end_time: attempt.end_time,
                            submitted_at: attempt.submitted_at,
                            total_score: attempt.total_score,
                            percentage: attempt.percentage,
                            passed: attempt.passed,
                        },
                        exam: attempt.exams,
                        questions: attempt.exams.exam_questions,
                        answers: attempt.exam_answers,
                    },
                };
            }

            return { error: "NOT_FOUND" as const };
        });

        if ("error" in payload && payload.error) {
            return errorResponse("NOT_FOUND", "Attempt not found", undefined, 404);
        }
        if (!("data" in payload) || !payload.data) {
            return errorResponse("NOT_FOUND", "Attempt not found", undefined, 404);
        }

        return successResponse(payload.data);
    } catch (error) {
        logger.error("exam_attempt_get_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

export async function PATCH(
    req: Request,
    { params }: { params: { id: string; attemptId: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }
        if (user.user_type !== "student") {
            return errorResponse(
                "FORBIDDEN",
                "Only students can update their attempts",
                undefined,
                403
            );
        }

        const { id: examId, attemptId } = params;
        const raw = await req.json();
        const body = await patchAttemptBodySchema.parseAsync(raw);

        const result = await withRLSContext(user.id, user.user_type, async (tx) => {
            const studentId = await getStudentIdForUser(tx, user.id);
            if (!studentId) {
                return { error: "FORBIDDEN" as const };
            }

            const attempt = await tx.exam_attempts.findFirst({
                where: { id: attemptId, exam_id: examId, student_id: studentId },
                include: {
                    exams: true,
                },
            });

            if (!attempt || attempt.status !== "in_progress") {
                return { error: "NOT_FOUND" as const };
            }

            if (body.action === "save" || body.action === "submit") {
                const list = body.answers ?? [];
                for (const a of list) {
                    await upsertAnswer(tx, attemptId, a.question_id, {
                        selected_option_id: a.selected_option_id ?? null,
                        answer_text: a.answer_text ?? null,
                    });
                }
            }

            if (body.action === "save") {
                const fresh = await tx.exam_attempts.findUnique({
                    where: { id: attemptId },
                    include: { exam_answers: true },
                });
                return { error: null, attempt: fresh };
            }

            // submit
            const now = new Date();
            const questions = await tx.exam_questions.findMany({
                where: {
                    exam_id: examId,
                    id: { in: attempt.selected_questions },
                    is_active: true,
                },
            });

            const ansRows = await tx.exam_answers.findMany({
                where: { attempt_id: attemptId },
            });
            const ansMap = new Map<
                string,
                { selected_option_id: string | null; answer_text: string | null }
            >();
            for (const r of ansRows) {
                ansMap.set(r.question_id, {
                    selected_option_id: r.selected_option_id,
                    answer_text: r.answer_text,
                });
            }

            const { total: earned, max: maxAuto } = scoreAttemptAgainstQuestions(questions, ansMap);

            const needsManual = questions.some(
                (q) =>
                    q.question_type !== "multiple_choice" &&
                    q.question_type !== "true_false"
            );

            const exam = attempt.exams;
            const passingMarks = Number(exam.passing_marks ?? 0);

            let nextStatus: "submitted" | "graded" = "graded";
            if (needsManual) {
                nextStatus = "submitted";
            }

            const totalScore = earned;
            let percentage = 0;
            if (maxAuto > 0) {
                percentage = (earned / maxAuto) * 100;
            }

            let passed: boolean | null = null;
            if (!needsManual) {
                passed = earned >= passingMarks;
            }

            const updated = await tx.exam_attempts.update({
                where: { id: attemptId },
                data: {
                    status: nextStatus,
                    end_time: now,
                    submitted_at: now,
                    total_score: totalScore,
                    percentage,
                    passed,
                    duration_seconds: attempt.start_time
                        ? Math.max(
                              0,
                              Math.floor((now.getTime() - attempt.start_time.getTime()) / 1000)
                          )
                        : null,
                    graded_at: nextStatus === "graded" ? now : null,
                },
            });

            return { error: null, attempt: updated };
        });

        if (result.error === "FORBIDDEN") {
            return errorResponse("FORBIDDEN", "No student profile for this account", undefined, 403);
        }
        if (result.error === "NOT_FOUND" || !("attempt" in result) || !result.attempt) {
            return errorResponse(
                "NOT_FOUND",
                "Attempt not found or already submitted",
                undefined,
                404
            );
        }

        return successResponse({ attempt: result.attempt });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("exam_attempt_patch_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
