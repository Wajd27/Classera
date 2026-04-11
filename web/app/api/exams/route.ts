import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { createExamSchema } from "@/lib/validators/exam";
import { z } from "zod";
import { Prisma, exam_status_enum } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";
import { instituteIdAllowed, resolveInstituteScope } from "@/lib/institute-scope";
import { isManagerLike } from "@/lib/teacher-student-scope";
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
        const courseId = searchParams.get("course_id");

        const { exams, total } = await withRLSContext(
            user.id,
            user.user_type,
            async (tx: Prisma.TransactionClient) => {
                const scope = await resolveInstituteScope(tx, user);
                if (scope.kind === "none") {
                    return { exams: [] as Awaited<ReturnType<typeof tx.exams.findMany>>, total: 0 };
                }

                const parts: Prisma.examsWhereInput[] = [];
                if (scope.kind === "ids") {
                    parts.push({ institute_id: { in: scope.ids } });
                }
                if (courseId) {
                    parts.push({ course_id: courseId });
                }
                const where: Prisma.examsWhereInput | undefined =
                    parts.length === 0 ? undefined : parts.length === 1 ? parts[0]! : { AND: parts };

                const [rows, count] = await Promise.all([
                    tx.exams.findMany({
                        where,
                        skip,
                        take: limit,
                        include: {
                            courses: { select: { title: true, code: true } },
                        },
                        orderBy: { exam_date: "asc" },
                    }),
                    tx.exams.count({ where }),
                ]);
                return { exams: rows, total: count };
            }
        );

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(exams, 200, {
            page,
            limit,
            total,
            totalPages,
        });

    } catch (error) {
        logger.error("exams_fetch_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

export async function POST(req: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const ut = user.user_type ?? "";
        if (!isManagerLike(ut) && ut !== "teacher") {
            return errorResponse(
                "FORBIDDEN",
                "Only managers and teachers can create exams",
                undefined,
                403
            );
        }

        const body = await req.json();
        const validatedData = await createExamSchema.parseAsync(body);

        const course = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            const row = await tx.courses.findUnique({
                where: { id: validatedData.course_id },
                select: { institute_id: true },
            });
            if (!row || !instituteIdAllowed(scope, row.institute_id)) {
                return null;
            }
            return row;
        });

        if (!course) {
            return errorResponse("NOT_FOUND", "Course not found", undefined, 404);
        }

        const { date, status, ...restData } = validatedData;
        const createData: Prisma.examsUncheckedCreateInput = {
            ...restData,
            exam_date: date,
            institute_id: course.institute_id,
            status: status as exam_status_enum,
        };

        const newExam = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.exams.create({
                data: createData
            });
        });

        return successResponse(
            { message: "Exam created successfully", exam: newExam },
            201
        );

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("exam_creation_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
