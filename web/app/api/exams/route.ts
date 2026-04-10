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

        const exams = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.exams.findMany({
                where: courseId ? { course_id: courseId } : undefined,
                skip,
                take: limit,
                include: {
                    courses: { select: { title: true, code: true } }
                },
                orderBy: { exam_date: 'asc' }
            });
        });

        const total = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.exams.count({
                where: courseId ? { course_id: courseId } : undefined,
            });
        });

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(exams, 200, {
            page,
            limit,
            total,
            totalPages,
        });

    } catch (error) {
        console.error("Exams fetch error:", error);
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
        const validatedData = await createExamSchema.parseAsync(body);

        const course = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.courses.findUnique({
                where: { id: validatedData.course_id },
                select: { institute_id: true }
            });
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
        console.error("Exam creation error:", error);
        return handleDatabaseError(error);
    }
}
