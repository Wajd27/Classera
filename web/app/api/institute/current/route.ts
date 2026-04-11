import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { Prisma } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";
import { isManagerLike } from "@/lib/teacher-student-scope";
import { logger, serializeError } from "@/lib/logger";
import { prisma } from "@/lib/db";
import { userCanAccessInstitute } from "@/lib/institute-access";

export const dynamic = 'force-dynamic'

const patchInstituteSchema = z.object({
    name: z.string().min(2).max(255).optional(),
    timezone: z.string().max(50).optional(),
    locale: z.string().max(10).optional(),
    primary_color: z.string().max(7).optional(),
    secondary_color: z.string().max(7).optional(),
    logo_url: z.string().url().optional().or(z.literal("")),
    email: z.string().email().optional().or(z.literal("")),
    phone: z.string().max(50).optional(),
});

export async function GET() {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }
        if (!user.institute_id) {
            return errorResponse(
                "NO_INSTITUTE",
                "No institute context for this account",
                undefined,
                403
            );
        }

        const institute = await withRLSContext(
            user.id,
            user.user_type,
            async (tx: Prisma.TransactionClient) => {
                return await tx.institutes.findUnique({
                    where: { id: user.institute_id! },
                });
            }
        );

        if (!institute) {
            return errorResponse("NOT_FOUND", "Institute not found", undefined, 404);
        }

        return successResponse(institute);
    } catch (error) {
        logger.error("institute_get_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

const switchInstituteSchema = z
    .object({ institute_id: z.string().uuid() })
    .strict();

export async function PATCH(req: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const raw = await req.json();

        const switchParsed = switchInstituteSchema.safeParse(raw);
        if (switchParsed.success) {
            if (!isManagerLike(user.user_type)) {
                return errorResponse(
                    "FORBIDDEN",
                    "Only managers can switch institute context",
                    undefined,
                    403
                );
            }
            const nextId = switchParsed.data.institute_id;
            const allowed = await userCanAccessInstitute(
                user.id,
                user.user_type,
                nextId
            );
            if (!allowed) {
                return errorResponse(
                    "FORBIDDEN",
                    "You do not have access to that institute",
                    undefined,
                    403
                );
            }
            const row = await prisma.users.findUnique({
                where: { id: user.id },
                select: { preferences: true },
            });
            const existing = row?.preferences;
            const base =
                existing &&
                typeof existing === "object" &&
                !Array.isArray(existing)
                    ? { ...(existing as Record<string, unknown>) }
                    : {};
            base.current_institute_id = nextId;
            await prisma.users.update({
                where: { id: user.id },
                data: { preferences: base as Prisma.InputJsonValue },
            });
            return successResponse({
                message: "Institute context updated",
                institute_id: nextId,
            });
        }

        if (!user.institute_id) {
            return errorResponse(
                "NO_INSTITUTE",
                "No institute context for this account",
                undefined,
                403
            );
        }

        if (!isManagerLike(user.user_type)) {
            return errorResponse(
                "FORBIDDEN",
                "Only institute managers can update institute settings",
                undefined,
                403
            );
        }

        const data = await patchInstituteSchema.parseAsync(raw);

        const cleaned = Object.fromEntries(
            Object.entries(data).filter(([, v]) => v !== undefined && v !== "")
        ) as Prisma.institutesUpdateInput;

        const updated = await withRLSContext(
            user.id,
            user.user_type,
            async (tx: Prisma.TransactionClient) => {
                return await tx.institutes.update({
                    where: { id: user.institute_id! },
                    data: cleaned,
                });
            }
        );

        return successResponse({
            message: "Institute updated",
            institute: updated,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("institute_patch_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
