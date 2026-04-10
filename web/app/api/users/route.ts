import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import {
    handleAuthError,
    handleDatabaseError,
    successResponse,
} from "@/lib/api-response";

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return handleAuthError();
        }

        const { searchParams } = new URL(req.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "10");
        const skip = (page - 1) * limit;

        const users = await withRLSContext(user.id, user.user_type, async (tx) => {
            return await tx.users.findMany({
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
                orderBy: {
                    created_at: 'desc'
                }
            });
        });

        const total = await withRLSContext(user.id, user.user_type, async (tx) => {
            return await tx.users.count();
        });

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(users, 200, {
            page,
            limit,
            total,
            totalPages,
        });

    } catch (error) {
        console.error("Users fetch error:", error);
        return handleDatabaseError(error);
    }
}
