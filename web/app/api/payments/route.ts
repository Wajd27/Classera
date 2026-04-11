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
import { instituteIdAllowed, resolveInstituteScope } from "@/lib/institute-scope";
import { idsForActiveStudents, isManagerLike } from "@/lib/teacher-student-scope";
import { logger, serializeError } from "@/lib/logger";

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
        const ut = user.user_type ?? "";

        if (ut === "teacher") {
            return errorResponse(
                "FORBIDDEN",
                "Teachers cannot access the payments list",
                undefined,
                403
            );
        }

        const { payments, total } = await withRLSContext(
            user.id,
            user.user_type,
            async (tx: Prisma.TransactionClient) => {
                const scope = await resolveInstituteScope(tx, user);
                if (scope.kind === "none") {
                    return {
                        payments: [] as Awaited<ReturnType<typeof tx.student_payments.findMany>>,
                        total: 0,
                    };
                }

                const parts: Prisma.student_paymentsWhereInput[] = [];
                if (scope.kind === "ids") {
                    parts.push({ institute_id: { in: scope.ids } });
                }
                if (ut === "student") {
                    const sids = await idsForActiveStudents(tx, user.id, scope);
                    if (!sids.length) {
                        return {
                            payments: [] as Awaited<ReturnType<typeof tx.student_payments.findMany>>,
                            total: 0,
                        };
                    }
                    parts.push({ student_id: { in: sids } });
                } else if (studentId) {
                    parts.push({ student_id: studentId });
                }
                const where: Prisma.student_paymentsWhereInput | undefined =
                    parts.length === 0 ? undefined : parts.length === 1 ? parts[0]! : { AND: parts };

                const [rows, count] = await Promise.all([
                    tx.student_payments.findMany({
                        where,
                        skip,
                        take: limit,
                        include: {
                            students: {
                                include: {
                                    users_students_user_idTousers: {
                                        select: { full_name: true, email: true },
                                    },
                                },
                            },
                        },
                        orderBy: { payment_date: "desc" },
                    }),
                    tx.student_payments.count({ where }),
                ]);
                return { payments: rows, total: count };
            }
        );

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(payments, 200, {
            page,
            limit,
            total,
            totalPages,
        });

    } catch (error) {
        logger.error("payments_fetch_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

export async function POST(req: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        if (!isManagerLike(user.user_type)) {
            return errorResponse(
                "FORBIDDEN",
                "Only institute managers can record payments",
                undefined,
                403
            );
        }

        const body = await req.json();
        const validatedData = await createPaymentSchema.parseAsync(body);

        const student = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            const row = await tx.students.findUnique({
                where: { id: validatedData.student_id },
                select: { institute_id: true },
            });
            if (!row || !instituteIdAllowed(scope, row.institute_id)) {
                return null;
            }
            return row;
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
        logger.error("payment_creation_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
