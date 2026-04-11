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
import { resolveInstituteScope, type InstituteScope } from "@/lib/institute-scope";
import {
    idsForActiveStudents,
    idsForActiveTeachers,
    isManagerLike,
} from "@/lib/teacher-student-scope";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = "force-dynamic";

function courseInstituteWhere(scope: InstituteScope, courseId: string): Prisma.coursesWhereInput {
    if (scope.kind === "none") {
        return { id: "00000000-0000-0000-0000-000000000000" };
    }
    if (scope.kind === "all") {
        return { id: courseId };
    }
    return { id: courseId, institute_id: { in: scope.ids } };
}

async function courseReadWhere(
    tx: Prisma.TransactionClient,
    user: { id: string; user_type?: string | null },
    scope: InstituteScope,
    courseId: string
): Promise<Prisma.coursesWhereInput> {
    const base = courseInstituteWhere(scope, courseId);
    const ut = user.user_type ?? "";

    if (isManagerLike(ut)) {
        return base;
    }

    if (ut === "teacher") {
        const tids = await idsForActiveTeachers(tx, user.id, scope);
        if (!tids.length) {
            return { id: "00000000-0000-0000-0000-000000000000" };
        }
        return { AND: [base, { teacher_id: { in: tids } }] };
    }

    if (ut === "student") {
        const sids = await idsForActiveStudents(tx, user.id, scope);
        if (!sids.length) {
            return { id: "00000000-0000-0000-0000-000000000000" };
        }
        return {
            AND: [
                base,
                {
                    course_enrollments: {
                        some: {
                            student_id: { in: sids },
                            enrollment_status: { notIn: ["dropped", "failed", "suspended"] },
                        },
                    },
                },
            ],
        };
    }

    return { id: "00000000-0000-0000-0000-000000000000" };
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

        const course = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            const where = await courseReadWhere(tx, user, scope, params.id);
            const ut = user.user_type ?? "";
            const enrollmentWhere =
                ut === "student"
                    ? {
                          where: {
                              student_id: {
                                  in: await idsForActiveStudents(tx, user.id, scope),
                              },
                          },
                      }
                    : {};

            return await tx.courses.findFirst({
                where,
                include: {
                    institutes: { select: { name: true } },
                    teachers: {
                        include: {
                            users: { select: { full_name: true } },
                        },
                    },
                    course_enrollments: {
                        ...enrollmentWhere,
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
                },
            });
        });

        if (!course) {
            return errorResponse("NOT_FOUND", "Course not found", undefined, 404);
        }

        return successResponse(course);

    } catch (error) {
        logger.error("course_fetch_error", serializeError(error));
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

        if (!isManagerLike(user.user_type)) {
            return errorResponse("FORBIDDEN", "You cannot update this course", undefined, 403);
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
            const scope = await resolveInstituteScope(tx, user);
            const existing = await tx.courses.findFirst({
                where: courseInstituteWhere(scope, params.id),
                select: { id: true },
            });
            if (!existing) {
                return null;
            }
            return tx.courses.update({
                where: { id: params.id },
                data: updateData,
            });
        });

        if (!updatedCourse) {
            return errorResponse("NOT_FOUND", "Course not found", undefined, 404);
        }

        return successResponse({
            message: "Course updated successfully",
            course: updatedCourse,
        });

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("course_update_error", serializeError(error));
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

        if (!isManagerLike(user.user_type)) {
            return errorResponse("FORBIDDEN", "You cannot delete this course", undefined, 403);
        }

        const deleted = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            const existing = await tx.courses.findFirst({
                where: courseInstituteWhere(scope, params.id),
                select: { id: true },
            });
            if (!existing) {
                return false;
            }
            await tx.courses.delete({ where: { id: params.id } });
            return true;
        });

        if (!deleted) {
            return errorResponse("NOT_FOUND", "Course not found", undefined, 404);
        }

        return successResponse({ message: "Course deleted successfully" });

    } catch (error) {
        logger.error("course_delete_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
