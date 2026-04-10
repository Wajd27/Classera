import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { createPaymentSchema } from "@/lib/validators/payment";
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
        const studentId = searchParams.get("student_id");

        const payments = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.student_payments.findMany({
                where: studentId ? { student_id: studentId } : undefined,
                skip,
                take: limit,
                include: {
                    students: {
                        include: {
                            users_students_user_idTousers: { select: { full_name: true, email: true } }
                        }
                    }
                },
                orderBy: { payment_date: 'desc' }
            });
        });

        const total = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.student_payments.count({
                where: studentId ? { student_id: studentId } : undefined,
            });
        });

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(payments, 200, {
            page,
            limit,
            total,
            totalPages,
        });

    } catch (error) {
        console.error("Payments fetch error:", error);
        return handleDatabaseError(error);
    }
}

export async function POST(req: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const body = await req.json();
        const validatedData = await createPaymentSchema.parseAsync(body);

        const student = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.students.findUnique({
                where: { id: validatedData.student_id },
                select: { institute_id: true }
            });
        });

        if (!student) {
            return errorResponse("NOT_FOUND", "Student not found", undefined, 404);
        }

        const {
            student_id,
            amount,
            payment_date,
            payment_method,
            payment_status,
            transaction_id,
            description,
            course_id,
            currency,
        } = validatedData;

        const createData: Prisma.student_paymentsUncheckedCreateInput = {
            student_id,
            amount,
            payment_date,
            payment_method,
            payment_status,
            institute_id: student.institute_id,
            ...(transaction_id ? { transaction_id } : {}),
            ...(description ? { description } : {}),
            ...(course_id ? { course_id } : {}),
            ...(currency ? { currency } : {}),
        };

        const newPayment = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.student_payments.create({
                data: createData
            });
        });

        return successResponse(
            { message: "Payment created successfully", payment: newPayment },
            201
        );

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        console.error("Payment creation error:", error);
        return handleDatabaseError(error);
    }
}
