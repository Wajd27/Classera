import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { updateExamSchema } from "@/lib/validators/exam";
import { z } from "zod";
import { Prisma, exam_status_enum } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";
import { resolveInstituteScope, type InstituteScope } from "@/lib/institute-scope";
import { logger, serializeError } from "@/lib/logger";
import { sanitizeExamQuestionForStudent } from "@/lib/exam-attempt-helpers";

export const dynamic = "force-dynamic";

function examAccessWhere(scope: InstituteScope, examId: string): Prisma.examsWhereInput {
    if (scope.kind === "none") {
        return { id: "00000000-0000-0000-0000-000000000000" };
    }
    if (scope.kind === "all") {
        return { id: examId };
    }
    return { id: examId, institute_id: { in: scope.ids } };
}

export async function GET(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const examRow = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            return await tx.exams.findFirst({
                where: examAccessWhere(scope, params.id),
                include: {
                    courses: { select: { title: true, code: true } },
                    exam_attempts: {
                        select: { id: true },
                    },
                    exam_questions: {
                        orderBy: [{ order_index: "asc" }, { created_at: "asc" }],
                    },
                },
            });
        });

        if (!examRow) {
            return errorResponse("NOT_FOUND", "Exam not found", undefined, 404);
        }

        const isStudent = user.user_type === "student";
        const { exam_questions: rawQuestions, ...examBase } = examRow;
        const visible = (rawQuestions ?? []).filter((q) =>
            isStudent ? q.is_active !== false : true
        );
        const exam_questions = visible.map((q) => {
            const row = isStudent ? sanitizeExamQuestionForStudent(q) : q;
            return {
                ...row,
                points: row.points != null ? Number(row.points) : row.points,
            };
        });

        return successResponse({ ...examBase, exam_questions });

    } catch (error) {
        logger.error("exam_fetch_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

export async function PUT(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const body = await req.json();
        const validatedData = await updateExamSchema.parseAsync(body);

        const { date, status, ...rest } = validatedData;
        const updatePayload: Prisma.examsUpdateInput = {
            ...Object.fromEntries(
                Object.entries(rest).filter(([_, v]) => v !== undefined)
            ),
            ...(date !== undefined && { exam_date: date }),
            ...(status !== undefined && { status: status as exam_status_enum }),
        };

        const updatedExam = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            const existing = await tx.exams.findFirst({
                where: examAccessWhere(scope, params.id),
                select: { id: true },
            });
            if (!existing) {
                return null;
            }
            return tx.exams.update({
                where: { id: params.id },
                data: updatePayload,
            });
        });

        if (!updatedExam) {
            return errorResponse("NOT_FOUND", "Exam not found", undefined, 404);
        }

        return successResponse({
            message: "Exam updated successfully",
            exam: updatedExam,
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("exam_update_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

/** Alias of `PUT` for clients that prefer `PATCH`. */
export async function PATCH(
    req: Request,
    ctx: { params: { id: string } }
) {
    return PUT(req, ctx);
}

export async function DELETE(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const deleted = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            const existing = await tx.exams.findFirst({
                where: examAccessWhere(scope, params.id),
                select: { id: true },
            });
            if (!existing) {
                return false;
            }
            await tx.exams.delete({ where: { id: params.id } });
            return true;
        });

        if (!deleted) {
            return errorResponse("NOT_FOUND", "Exam not found", undefined, 404);
        }

        return successResponse({ message: "Exam deleted successfully" });

    } catch (error) {
        logger.error("exam_delete_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
