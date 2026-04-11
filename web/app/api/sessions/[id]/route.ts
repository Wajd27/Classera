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
import { resolveInstituteScope, type InstituteScope } from "@/lib/institute-scope";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = "force-dynamic";

function sessionAccessWhere(scope: InstituteScope, sessionId: string): Prisma.course_sessionsWhereInput {
    if (scope.kind === "none") {
        return { id: "00000000-0000-0000-0000-000000000000" };
    }
    if (scope.kind === "all") {
        return { id: sessionId };
    }
    return { id: sessionId, institute_id: { in: scope.ids } };
}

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
            const scope = await resolveInstituteScope(tx, user);
            return await tx.course_sessions.findFirst({
                where: sessionAccessWhere(scope, params.id),
                include: {
                    courses: { select: { title: true, code: true } },
                },
            });
        });

        if (!sessionRow) {
            return errorResponse("NOT_FOUND", "Session not found", undefined, 404);
        }

        return successResponse(sessionRow);

    } catch (error) {
        logger.error("session_fetch_error", serializeError(error));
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
            const scope = await resolveInstituteScope(tx, user);
            const existing = await tx.course_sessions.findFirst({
                where: sessionAccessWhere(scope, params.id),
                select: { id: true },
            });
            if (!existing) {
                return null;
            }
            return tx.course_sessions.update({
                where: { id: params.id },
                data: updateData,
            });
        });

        if (!updatedSession) {
            return errorResponse("NOT_FOUND", "Session not found", undefined, 404);
        }

        return successResponse({
            message: "Session updated successfully",
            session: updatedSession,
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("session_update_error", serializeError(error));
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

        const deleted = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            const existing = await tx.course_sessions.findFirst({
                where: sessionAccessWhere(scope, params.id),
                select: { id: true },
            });
            if (!existing) {
                return false;
            }
            await tx.course_sessions.delete({ where: { id: params.id } });
            return true;
        });

        if (!deleted) {
            return errorResponse("NOT_FOUND", "Session not found", undefined, 404);
        }

        return successResponse({ message: "Session deleted successfully" });

    } catch (error) {
        logger.error("session_delete_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
