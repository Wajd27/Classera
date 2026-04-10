import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { updateSessionSchema } from "@/lib/validators/session";
import { z } from "zod";
import { Prisma, session_status_enum } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";

export const dynamic = 'force-dynamic'

export async function GET(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const sessionRow = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.course_sessions.findUnique({
                where: { id: params.id },
                include: {
                    courses: { select: { title: true, code: true } }
                }
            });
        });

        if (!sessionRow) {
            return errorResponse("NOT_FOUND", "Session not found", undefined, 404);
        }

        return successResponse(sessionRow);

    } catch (error) {
        console.error("Session fetch error:", error);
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
        const validatedData = await updateSessionSchema.parseAsync(body);

        const { meeting_link, status, ...restData } = validatedData;
        const updateData: Prisma.course_sessionsUpdateInput = {
            ...Object.fromEntries(
                Object.entries(restData).filter(([_, value]) => value !== undefined)
            ),
            ...(meeting_link !== undefined && { meeting_url: meeting_link }),
            ...(status !== undefined && { status: status as session_status_enum })
        };

        const updatedSession = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.course_sessions.update({
                where: { id: params.id },
                data: updateData
            });
        });

        return successResponse({
            message: "Session updated successfully",
            session: updatedSession
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        console.error("Session update error:", error);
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

        await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            await tx.course_sessions.delete({
                where: { id: params.id }
            });
        });

        return successResponse({ message: "Session deleted successfully" });

    } catch (error) {
        console.error("Session delete error:", error);
        return handleDatabaseError(error);
    }
}
