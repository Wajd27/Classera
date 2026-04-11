import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { Prisma } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    successResponse,
} from "@/lib/api-response";
import { resolveInstituteScope } from "@/lib/institute-scope";
import { isManagerLike } from "@/lib/teacher-student-scope";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = "force-dynamic";

/** Active `students` rows in the caller's institute(s), for payments and admin pickers (managers only). */
export async function GET() {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }
        if (!isManagerLike(user.user_type)) {
            return errorResponse(
                "FORBIDDEN",
                "Only institute managers can list students for this picker",
                undefined,
                403
            );
        }

        const rows = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            if (scope.kind === "none") {
                return [];
            }
            const where: Prisma.studentsWhereInput =
                scope.kind === "all"
                    ? { is_active: true }
                    : { institute_id: { in: scope.ids }, is_active: true };

            return tx.students.findMany({
                where,
                orderBy: { created_at: "desc" },
                take: 500,
                select: {
                    id: true,
                    user_id: true,
                    users_students_user_idTousers: { select: { full_name: true, email: true } },
                },
            });
        });

        const data = rows.map((s) => ({
            id: s.id,
            user_id: s.user_id,
            full_name: s.users_students_user_idTousers?.full_name?.trim() || "Student",
            email: s.users_students_user_idTousers?.email ?? "",
        }));

        return successResponse(data, 200);
    } catch (error) {
        logger.error("institute_students_list_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
