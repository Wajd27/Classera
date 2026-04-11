import { auth } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { Prisma } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    successResponse,
} from "@/lib/api-response";
import { isManagerLike } from "@/lib/teacher-student-scope";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = "force-dynamic";

/** Institutes the caller may switch to (managers: assigned rows; super_admin: managers or all active). */
export async function GET() {
    try {
        const session = await auth();
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }
        if (!isManagerLike(user.user_type)) {
            return errorResponse(
                "FORBIDDEN",
                "Institute list is only available to managers",
                undefined,
                403
            );
        }

        const ut = user.user_type ?? "";
        const institutes = await withRLSContext(
            user.id,
            ut,
            async (tx: Prisma.TransactionClient) => {
                const managed = await tx.institute_managers.findMany({
                    where: { user_id: user.id, is_active: true },
                    include: {
                        institutes: { select: { id: true, name: true } },
                    },
                    orderBy: [{ is_primary: "desc" }, { assigned_at: "asc" }],
                });
                const fromRows = managed.map((m) => ({
                    id: m.institutes.id,
                    name: m.institutes.name,
                }));
                if (fromRows.length > 0) {
                    return fromRows;
                }
                if (ut === "super_admin") {
                    return tx.institutes.findMany({
                        where: { is_active: true },
                        take: 100,
                        select: { id: true, name: true },
                        orderBy: { name: "asc" },
                    });
                }
                return [];
            }
        );

        return successResponse({
            institutes,
            current_institute_id: session?.user?.institute_id ?? null,
        });
    } catch (error) {
        logger.error("institute_managed_list_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
