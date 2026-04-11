import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { Prisma } from "@prisma/client";
import {
    handleAuthError,
    handleDatabaseError,
    successResponse,
} from "@/lib/api-response";
import { resolveInstituteScope } from "@/lib/institute-scope";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = "force-dynamic";

/** Active `teachers` profiles in the caller's institute(s) (for course assignment, etc.). */
export async function GET() {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const rows = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            if (scope.kind === "none") {
                return [];
            }
            const where: Prisma.teachersWhereInput =
                scope.kind === "all"
                    ? { is_active: true }
                    : { institute_id: { in: scope.ids }, is_active: true };

            return tx.teachers.findMany({
                where,
                orderBy: { created_at: "desc" },
                select: {
                    id: true,
                    user_id: true,
                    users: { select: { full_name: true, email: true } },
                },
            });
        });

        const data = rows.map((t) => ({
            id: t.id,
            user_id: t.user_id,
            full_name: t.users?.full_name?.trim() || t.users?.email || "Teacher",
            email: t.users?.email ?? "",
        }));

        return successResponse(data, 200);
    } catch (error) {
        logger.error("institute_teachers_list_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
