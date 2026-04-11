import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    successResponse,
} from "@/lib/api-response";
import type { Prisma } from "@prisma/client";
import { resolveInstituteScope, usersWhereForInstituteIds } from "@/lib/institute-scope";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return handleAuthError();
        }

        const ut = user.user_type ?? "";
        if (ut === "teacher" || ut === "student") {
            return errorResponse(
                "FORBIDDEN",
                "You do not have access to the user directory",
                undefined,
                403
            );
        }

        const { searchParams } = new URL(req.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "10");
        const skip = (page - 1) * limit;

        const { users, total } = await withRLSContext(user.id, user.user_type ?? "", async (tx) => {
            const scope = await resolveInstituteScope(tx, user);

            if (scope.kind === "none") {
                return { users: [] as Awaited<ReturnType<typeof tx.users.findMany>>, total: 0 };
            }

            const where: Prisma.usersWhereInput | undefined =
                scope.kind === "all" ? undefined : usersWhereForInstituteIds(scope.ids);

            const [rows, count] = await Promise.all([
                tx.users.findMany({
                    where,
                    skip,
                    take: limit,
                    select: {
                        id: true,
                        email: true,
                        full_name: true,
                        user_type: true,
                        is_active: true,
                        created_at: true,
                    },
                    orderBy: { created_at: "desc" },
                }),
                tx.users.count({ where }),
            ]);
            return { users: rows, total: count };
        });

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(users, 200, {
            page,
            limit,
            total,
            totalPages,
        });
    } catch (error) {
        logger.error("users_fetch_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
