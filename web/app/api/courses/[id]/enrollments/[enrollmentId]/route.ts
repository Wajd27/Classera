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
import { resolveCourseForEnrollmentManagement } from "@/lib/course-enrollment-access";
import { logger, serializeError } from "@/lib/logger";
import { patchEnrollmentGradesSchema } from "@/lib/validators/enrollment";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function PATCH(
    req: Request,
    { params }: { params: { id: string; enrollmentId: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const body = await req.json();
        const data = await patchEnrollmentGradesSchema.parseAsync(body);

        const hasAny =
            data.current_grade !== undefined ||
            data.final_grade !== undefined ||
            data.letter_grade !== undefined;
        if (!hasAny) {
            return errorResponse("VALIDATION_ERROR", "No grade fields to update", undefined, 400);
        }

        const updated = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const course = await resolveCourseForEnrollmentManagement(tx, user, params.id);
            if (!course) {
                return { kind: "forbidden" as const };
            }

            const enrollment = await tx.course_enrollments.findFirst({
                where: {
                    id: params.enrollmentId,
                    course_id: params.id,
                },
            });
            if (!enrollment) {
                return { kind: "not_found" as const };
            }

            const payload: Prisma.course_enrollmentsUpdateInput = {};
            if (data.current_grade !== undefined) {
                payload.current_grade = data.current_grade;
            }
            if (data.final_grade !== undefined) {
                payload.final_grade = data.final_grade;
            }
            if (data.letter_grade !== undefined) {
                payload.letter_grade = data.letter_grade === null ? null : data.letter_grade;
            }

            const row = await tx.course_enrollments.update({
                where: { id: params.enrollmentId },
                data: payload,
            });
            return { kind: "ok" as const, enrollment: row };
        });

        if (updated.kind === "forbidden") {
            return errorResponse("FORBIDDEN", "You cannot manage enrollments for this course", undefined, 403);
        }
        if (updated.kind === "not_found") {
            return errorResponse("NOT_FOUND", "Enrollment not found", undefined, 404);
        }

        return successResponse({ enrollment: updated.enrollment });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("enrollment_patch_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

export async function DELETE(
    _req: Request,
    { params }: { params: { id: string; enrollmentId: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const ok = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const course = await resolveCourseForEnrollmentManagement(tx, user, params.id);
            if (!course) {
                return false;
            }

            const enrollment = await tx.course_enrollments.findFirst({
                where: {
                    id: params.enrollmentId,
                    course_id: params.id,
                },
                select: { id: true },
            });
            if (!enrollment) {
                return null;
            }

            await tx.course_enrollments.delete({ where: { id: params.enrollmentId } });
            return true;
        });

        if (ok === false) {
            return errorResponse("FORBIDDEN", "You cannot manage enrollments for this course", undefined, 403);
        }
        if (ok === null) {
            return errorResponse("NOT_FOUND", "Enrollment not found", undefined, 404);
        }

        return successResponse({ message: "Enrollment removed" });
    } catch (error) {
        logger.error("enrollment_delete_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
