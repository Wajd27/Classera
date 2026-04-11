import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";
import { resolveInstituteScope, usersWhereForInstituteIds } from "@/lib/institute-scope";
import { isManagerLike } from "@/lib/teacher-student-scope";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = "force-dynamic";

const updateUserSchema = z.object({
    full_name: z.string().min(2).optional(),
    is_active: z.boolean().optional(),
});

export async function GET(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const ut = user.user_type ?? "";
        if ((ut === "teacher" || ut === "student") && params.id !== user.id) {
            return errorResponse("FORBIDDEN", "You can only view your own profile here", undefined, 403);
        }

        const fetchedUser = await withRLSContext(user.id, user.user_type, async (tx) => {
            const scope = await resolveInstituteScope(tx, user);
            if (scope.kind === "none") {
                return null;
            }
            const where: Prisma.usersWhereInput =
                scope.kind === "all"
                    ? { id: params.id }
                    : { AND: [{ id: params.id }, usersWhereForInstituteIds(scope.ids)] };

            return await tx.users.findFirst({
                where,
                select: {
                    id: true,
                    email: true,
                    full_name: true,
                    user_type: true,
                    is_active: true,
                    created_at: true,
                    students_students_user_idTousers: {
                        select: { institute_id: true },
                    },
                    teachers: {
                        select: { institute_id: true },
                    },
                },
            });
        });

        if (!fetchedUser) {
            return errorResponse("NOT_FOUND", "User not found", undefined, 404);
        }

        return successResponse(fetchedUser);

    } catch (error) {
        logger.error("user_fetch_error", serializeError(error));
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

        if (!isManagerLike(user.user_type)) {
            return errorResponse("FORBIDDEN", "You cannot update users", undefined, 403);
        }

        const body = await req.json();
        const validatedData = await updateUserSchema.parseAsync(body);

        const updatedUser = await withRLSContext(user.id, user.user_type, async (tx) => {
            const scope = await resolveInstituteScope(tx, user);
            if (scope.kind === "none") {
                return null;
            }
            const where: Prisma.usersWhereInput =
                scope.kind === "all"
                    ? { id: params.id }
                    : { AND: [{ id: params.id }, usersWhereForInstituteIds(scope.ids)] };

            const existing = await tx.users.findFirst({
                where,
                select: { id: true },
            });
            if (!existing) {
                return null;
            }
            return tx.users.update({
                where: { id: params.id },
                data: validatedData,
                select: {
                    id: true,
                    email: true,
                    full_name: true,
                    user_type: true,
                    is_active: true,
                    updated_at: true,
                },
            });
        });

        if (!updatedUser) {
            return errorResponse("NOT_FOUND", "User not found", undefined, 404);
        }

        return successResponse({
            message: "User updated successfully",
            user: updatedUser,
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("user_update_error", serializeError(error));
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

        if (!isManagerLike(user.user_type)) {
            return errorResponse("FORBIDDEN", "You cannot delete users", undefined, 403);
        }

        const deleted = await withRLSContext(user.id, user.user_type, async (tx) => {
            const scope = await resolveInstituteScope(tx, user);
            if (scope.kind === "none") {
                return false;
            }
            const where: Prisma.usersWhereInput =
                scope.kind === "all"
                    ? { id: params.id }
                    : { AND: [{ id: params.id }, usersWhereForInstituteIds(scope.ids)] };

            const existing = await tx.users.findFirst({
                where,
                select: { id: true },
            });
            if (!existing) {
                return false;
            }
            await tx.users.delete({ where: { id: params.id } });
            return true;
        });

        if (!deleted) {
            return errorResponse("NOT_FOUND", "User not found", undefined, 404);
        }

        return successResponse({ message: "User deleted successfully" });

    } catch (error) {
        logger.error("user_delete_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
