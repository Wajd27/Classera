import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { Prisma } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    successResponse,
} from "@/lib/api-response";
import { logger, serializeError } from "@/lib/logger";
import {
    examIsOpenForAttempt,
    getStudentIdForUser,
} from "@/lib/exam-attempt-helpers";
import { resolveInstituteScope } from "@/lib/institute-scope";
import { isManagerLike } from "@/lib/teacher-student-scope";

export const dynamic = "force-dynamic";

export async function GET(
    _req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const examId = params.id;

        const rows = await withRLSContext(user.id, user.user_type, async (tx) => {
            const ut = user.user_type ?? "";
            if (ut === "student") {
                const sid = await getStudentIdForUser(tx, user.id);
                if (!sid) {
                    return [];
                }
                return tx.exam_attempts.findMany({
                    where: { exam_id: examId, student_id: sid },
                    orderBy: { attempt_number: "desc" },
                    include: {
                        exams: {
                            select: {
                                title: true,
                                status: true,
                                course_id: true,
                            },
                        },
                    },
                });
            }

            if (ut === "teacher" || isManagerLike(ut)) {
                const scope = await resolveInstituteScope(tx, user);
                if (scope.kind === "none") {
                    return [];
                }
                const examWhere: Prisma.examsWhereInput =
                    scope.kind === "all"
                        ? { id: examId }
                        : { id: examId, institute_id: { in: scope.ids } };
                const exam = await tx.exams.findFirst({
                    where: examWhere,
                    select: { id: true },
                });
                if (!exam) {
                    return [];
                }
                return tx.exam_attempts.findMany({
                    where: { exam_id: examId },
                    orderBy: [{ submitted_at: "desc" }, { start_time: "desc" }],
                    include: {
                        students: {
                            select: {
                                users_students_user_idTousers: {
                                    select: { full_name: true, email: true },
                                },
                            },
                        },
                    },
                });
            }

            return [];
        });

        return successResponse(rows);
    } catch (error) {
        logger.error("exam_attempts_list_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

export async function POST(_req: Request, { params }: { params: { id: string } }) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }
        if (user.user_type !== "student") {
            return errorResponse(
                "FORBIDDEN",
                "Only students can start an exam attempt",
                undefined,
                403
            );
        }

        const examId = params.id;
        const now = new Date();

        const created = await withRLSContext(user.id, user.user_type, async (tx) => {
            const studentId = await getStudentIdForUser(tx, user.id);
            if (!studentId) {
                return { error: "NO_STUDENT" as const };
            }

            const exam = await tx.exams.findFirst({
                where: { id: examId },
                include: {
                    exam_questions: {
                        where: { is_active: true },
                        orderBy: [{ order_index: "asc" }, { created_at: "asc" }],
                        select: { id: true },
                    },
                },
            });

            if (!exam) {
                return { error: "NOT_FOUND" as const };
            }

            if (exam.status !== "published") {
                return { error: "NOT_AVAILABLE" as const };
            }

            if (!examIsOpenForAttempt(exam, now)) {
                return { error: "CLOSED" as const };
            }

            const enrollment = await tx.course_enrollments.findFirst({
                where: {
                    student_id: studentId,
                    course_id: exam.course_id,
                    enrollment_status: { notIn: ["dropped", "failed", "suspended"] },
                },
                select: { id: true },
            });
            if (!enrollment) {
                return { error: "NOT_ENROLLED" as const };
            }

            const qIds = exam.exam_questions.map((q) => q.id);
            if (qIds.length === 0) {
                return { error: "NO_QUESTIONS" as const };
            }

            const prior = await tx.exam_attempts.count({
                where: { exam_id: examId, student_id: studentId },
            });
            const max = exam.max_attempts ?? 1;
            if (prior >= max) {
                return { error: "MAX_ATTEMPTS" as const };
            }

            const attemptNumber = prior + 1;

            const attempt = await tx.exam_attempts.create({
                data: {
                    exam_id: examId,
                    student_id: studentId,
                    attempt_number: attemptNumber,
                    selected_questions: qIds,
                    status: "in_progress",
                    start_time: now,
                },
            });

            return { error: null, attempt };
        });

        if ("error" in created && created.error === "NO_STUDENT") {
            return errorResponse("FORBIDDEN", "No student profile for this account", undefined, 403);
        }
        if ("error" in created && created.error === "NOT_FOUND") {
            return errorResponse("NOT_FOUND", "Exam not found", undefined, 404);
        }
        if ("error" in created && created.error === "NOT_AVAILABLE") {
            return errorResponse("FORBIDDEN", "Exam is not published", undefined, 403);
        }
        if ("error" in created && created.error === "CLOSED") {
            return errorResponse("FORBIDDEN", "Exam is not available at this time", undefined, 403);
        }
        if ("error" in created && created.error === "NOT_ENROLLED") {
            return errorResponse("FORBIDDEN", "You are not enrolled in this course", undefined, 403);
        }
        if ("error" in created && created.error === "NO_QUESTIONS") {
            return errorResponse(
                "INVALID_STATE",
                "This exam has no questions yet",
                undefined,
                400
            );
        }
        if ("error" in created && created.error === "MAX_ATTEMPTS") {
            return errorResponse(
                "FORBIDDEN",
                "Maximum attempts reached for this exam",
                undefined,
                403
            );
        }

        if (!("attempt" in created) || !created.attempt) {
            return handleDatabaseError(new Error("unexpected_attempt_create"));
        }

        return successResponse({ attempt: created.attempt }, 201);
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            return errorResponse(
                "CONFLICT",
                "Could not create attempt (duplicate or conflict)",
                undefined,
                409
            );
        }
        logger.error("exam_attempt_create_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
