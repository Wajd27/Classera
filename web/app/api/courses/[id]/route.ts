import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { updateCourseSchema } from "@/lib/validators/course";
import { z } from "zod";
import { Prisma, course_status_enum } from "@prisma/client";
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

        const course = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.courses.findUnique({
                where: { id: params.id },
                include: {
                    institutes: { select: { name: true } },
                    teachers: {
                        include: {
                            users: { select: { full_name: true } }
                        }
                    },
                    course_enrollments: {
                        include: {
                            students: {
                                include: {
                                    users_students_user_idTousers: {
                                        select: { full_name: true, email: true },
                                    },
                                },
                            },
                        },
                    },
                }
            });
        });

        if (!course) {
            return errorResponse("NOT_FOUND", "Course not found", undefined, 404);
        }

        return successResponse(course);

    } catch (error) {
        console.error("Course fetch error:", error);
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
        const validatedData = await updateCourseSchema.parseAsync(body);

        const updateData: Prisma.coursesUpdateInput = Object.fromEntries(
            Object.entries(validatedData)
                .filter(([_, value]) => value !== undefined)
                .map(([key, value]) => [
                    key,
                    key === 'status' ? (value as course_status_enum) : value
                ])
        ) as Prisma.coursesUpdateInput;

        const updatedCourse = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.courses.update({
                where: { id: params.id },
                data: updateData
            });
        });

        return successResponse({
            message: "Course updated successfully",
            course: updatedCourse
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        console.error("Course update error:", error);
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

        await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            await tx.courses.delete({
                where: { id: params.id }
            });
        });

        return successResponse({ message: "Course deleted successfully" });

    } catch (error) {
        console.error("Course delete error:", error);
        return handleDatabaseError(error);
    }
}
