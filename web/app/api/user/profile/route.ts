import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import {
    handleAuthError,
    handleDatabaseError,
    successResponse,
} from "@/lib/api-response";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return handleAuthError();
        }

        const profile = await withRLSContext(user.id, user.user_type, async (tx) => {
            return await tx.users.findUnique({
                where: { id: user.id },
                include: {
                    students_students_user_idTousers: true,
                    teachers: true,
                    institute_managers_institute_managers_user_idTousers: true,
                }
            });
        });

        return successResponse(profile);
    } catch (error) {
        logger.error("profile_fetch_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
