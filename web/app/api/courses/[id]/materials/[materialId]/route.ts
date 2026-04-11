import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { Prisma } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    successResponse,
} from "@/lib/api-response";
import { resolveCourseForEnrollmentManagement } from "@/lib/course-enrollment-access";
import { logger, serializeError } from "@/lib/logger";
import { del } from "@vercel/blob";

export const dynamic = "force-dynamic";

export async function DELETE(
    _req: Request,
    { params }: { params: { id: string; materialId: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const token = process.env.BLOB_READ_WRITE_TOKEN;

        const result = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const course = await resolveCourseForEnrollmentManagement(tx, user, params.id);
            if (!course) {
                return { error: "forbidden" as const };
            }

            const row = await tx.course_materials.findFirst({
                where: { id: params.materialId, course_id: params.id },
            });
            if (!row) {
                return { error: "not_found" as const };
            }

            if (token?.trim() && row.file_url?.startsWith("https://")) {
                try {
                    await del(row.file_url, { token });
                } catch (e) {
                    logger.error("blob_delete_failed", serializeError(e));
                    return { error: "blob_failed" as const };
                }
            }

            await tx.course_materials.delete({ where: { id: row.id } });

            return { error: null };
        });

        if (result.error === "forbidden") {
            return errorResponse(
                "FORBIDDEN",
                "You cannot delete materials for this course",
                undefined,
                403
            );
        }
        if (result.error === "not_found") {
            return errorResponse("NOT_FOUND", "Material not found", undefined, 404);
        }
        if (result.error === "blob_failed") {
            return errorResponse(
                "BAD_GATEWAY",
                "Could not remove file from storage. Try again.",
                undefined,
                502
            );
        }

        return successResponse({ message: "Material removed" });
    } catch (error) {
        logger.error("course_materials_delete_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
