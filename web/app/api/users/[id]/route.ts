import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { z } from "zod";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";

export const dynamic = 'force-dynamic'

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

        const fetchedUser = await withRLSContext(user.id, user.user_type, async (tx) => {
            return await tx.users.findUnique({
                where: { id: params.id },
                select: {
                    id: true,
                    email: true,
                    full_name: true,
                    user_type: true,
                    is_active: true,
                    created_at: true,
                    students_students_user_idTousers: {
                        select: { institute_id: true }
                    },
                    teachers: {
                        select: { institute_id: true }
                    }
                }
            });
        });

        if (!fetchedUser) {
            return errorResponse("NOT_FOUND", "User not found", undefined, 404);
        }

        return successResponse(fetchedUser);

    } catch (error) {
        console.error("User fetch error:", error);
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
        const validatedData = await updateUserSchema.parseAsync(body);

        const updatedUser = await withRLSContext(user.id, user.user_type, async (tx) => {
            return await tx.users.update({
                where: { id: params.id },
                data: validatedData,
                select: {
                    id: true,
                    email: true,
                    full_name: true,
                    user_type: true,
                    is_active: true,
                    updated_at: true
                }
            });
        });

        return successResponse({
            message: "User updated successfully",
            user: updatedUser
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        console.error("User update error:", error);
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

        await withRLSContext(user.id, user.user_type, async (tx) => {
            await tx.users.delete({
                where: { id: params.id }
            });
        });

        return successResponse({ message: "User deleted successfully" });

    } catch (error) {
        console.error("User delete error:", error);
        return handleDatabaseError(error);
    }
}
