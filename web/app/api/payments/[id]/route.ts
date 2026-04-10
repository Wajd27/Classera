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

        const payment = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.student_payments.findUnique({
                where: { id: params.id },
                include: {
                    students: {
                        include: {
                            users_students_user_idTousers: { select: { full_name: true, email: true } }
                        }
                    }
                }
            });
        });

        if (!payment) {
            return errorResponse("NOT_FOUND", "Payment not found", undefined, 404);
        }

        return successResponse(payment);

    } catch (error) {
        console.error("Payment fetch error:", error);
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
            return await tx.student_payments.update({
                where: { id: params.id },
                data: validatedData
            });
        });

        return successResponse({
            message: "Payment updated successfully",
            payment: updatedPayment
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        console.error("Payment update error:", error);
        return handleDatabaseError(error);
    }
}
