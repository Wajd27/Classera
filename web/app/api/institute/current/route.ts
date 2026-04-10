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
        console.error("Institute GET error:", error);
        return handleDatabaseError(error);
    }
}

export async function PATCH(req: Request) {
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

        const body = await req.json();
        const data = await patchInstituteSchema.parseAsync(body);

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
        console.error("Institute PATCH error:", error);
        return handleDatabaseError(error);
    }
}
