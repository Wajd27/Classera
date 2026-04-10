import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { createCourseSchema } from "@/lib/validators/course";
import { z } from "zod";
import { Prisma, course_status_enum } from "@prisma/client";
import {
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
        const instituteId = searchParams.get("institute_id");

        const courses = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.courses.findMany({
                where: instituteId ? { institute_id: instituteId } : undefined,
                skip,
                take: limit,
                include: {
                    institutes: { select: { name: true } },
                    teachers: {
                        include: {
                            users: { select: { full_name: true } }
                        }
                    }
                },
                orderBy: { created_at: 'desc' }
            });
        });

        const total = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.courses.count({
                where: instituteId ? { institute_id: instituteId } : undefined,
            });
        });

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(courses, 200, {
            page,
            limit,
            total,
            totalPages,
        });

    } catch (error) {
        console.error("Courses fetch error:", error);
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
        const validatedData = await createCourseSchema.parseAsync(body);

        const createData: Prisma.coursesUncheckedCreateInput = {
            ...validatedData,
            status: validatedData.status as course_status_enum,
            objectives: [],
            prerequisites: [],
            tags: [],
            co_teachers: [],
        };

        const newCourse = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.courses.create({
                data: createData
            });
        });

        return successResponse(
            { message: "Course created successfully", course: newCourse },
            201
        );

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        console.error("Course creation error:", error);
        return handleDatabaseError(error);
    }
}
