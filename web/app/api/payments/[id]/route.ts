import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { updatePaymentSchema } from "@/lib/validators/payment";
import { z } from "zod";
import { Prisma } from "@prisma/client";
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

function paymentAccessWhere(scope: InstituteScope, paymentId: string): Prisma.student_paymentsWhereInput {
    if (scope.kind === "none") {
        return { id: "00000000-0000-0000-0000-000000000000" };
    }
    if (scope.kind === "all") {
        return { id: paymentId };
    }
    return { id: paymentId, institute_id: { in: scope.ids } };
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

        const payment = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            return await tx.student_payments.findFirst({
                where: paymentAccessWhere(scope, params.id),
                include: {
                    students: {
                        include: {
                            users_students_user_idTousers: {
                                select: { full_name: true, email: true },
                            },
                        },
                    },
                },
            });
        });

        if (!payment) {
            return errorResponse("NOT_FOUND", "Payment not found", undefined, 404);
        }

        return successResponse(payment);

    } catch (error) {
        logger.error("payment_fetch_error", serializeError(error));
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
        const validatedData = await updatePaymentSchema.parseAsync(body);

        const updatedPayment = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            const existing = await tx.student_payments.findFirst({
                where: paymentAccessWhere(scope, params.id),
                select: { id: true },
            });
            if (!existing) {
                return null;
            }
            return tx.student_payments.update({
                where: { id: params.id },
                data: validatedData,
            });
        });

        if (!updatedPayment) {
            return errorResponse("NOT_FOUND", "Payment not found", undefined, 404);
        }

        return successResponse({
            message: "Payment updated successfully",
            payment: updatedPayment,
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("payment_update_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
