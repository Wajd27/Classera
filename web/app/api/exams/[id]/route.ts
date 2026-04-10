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

export const dynamic = 'force-dynamic'

export async function GET(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const exam = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.exams.findUnique({
                where: { id: params.id },
                include: {
                    courses: { select: { title: true, code: true } },
                    exam_attempts: {
                        select: { id: true }
                    }
                }
            });
        });

        if (!exam) {
            return errorResponse("NOT_FOUND", "Exam not found", undefined, 404);
        }

        return successResponse(exam);

    } catch (error) {
        console.error("Exam fetch error:", error);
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
            return await tx.exams.update({
                where: { id: params.id },
                data: updatePayload
            });
        });

        return successResponse({
            message: "Exam updated successfully",
            exam: updatedExam
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        console.error("Exam update error:", error);
        return handleDatabaseError(error);
    }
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

        await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            await tx.exams.delete({
                where: { id: params.id }
            });
        });

        return successResponse({ message: "Exam deleted successfully" });

    } catch (error) {
        console.error("Exam delete error:", error);
        return handleDatabaseError(error);
    }
}
