import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { createCourseSchema } from "@/lib/validators/course";
import { z } from "zod";
import { Prisma, course_status_enum } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";
import { instituteIdAllowed, resolveInstituteScope } from "@/lib/institute-scope";
import {
    courseIdsForEnrolledStudents,
    idsForActiveStudents,
    idsForActiveTeachers,
    isManagerLike,
} from "@/lib/teacher-student-scope";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = "force-dynamic";

class TeacherNotFoundError extends Error {
    constructor() {
        super(
            "No active teacher profile matches that ID in this institute. Pick a teacher from the list or leave the field empty."
        );
        this.name = "TeacherNotFoundError";
    }
}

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
        const instituteParam = searchParams.get("institute_id");
        const enrollmentCounts = searchParams.get("enrollment_counts") === "1";

        const { courses, total, forbidden } = await withRLSContext(
            user.id,
            user.user_type,
            async (tx: Prisma.TransactionClient) => {
                const scope = await resolveInstituteScope(tx, user);
                if (scope.kind === "none") {
                    return { courses: [] as Awaited<ReturnType<typeof tx.courses.findMany>>, total: 0 };
                }
                if (instituteParam && !instituteIdAllowed(scope, instituteParam)) {
                    return {
                        courses: [] as Awaited<ReturnType<typeof tx.courses.findMany>>,
                        total: 0,
                        forbidden: true,
                    };
                }

                let where: Prisma.coursesWhereInput | undefined;
                if (scope.kind === "all") {
                    where = instituteParam ? { institute_id: instituteParam } : undefined;
                } else {
                    where = instituteParam
                        ? { institute_id: instituteParam }
                        : { institute_id: { in: scope.ids } };
                }

                const ut = user.user_type ?? "";
                const teacherSelf = searchParams.get("teacher_self") === "1";
                const enrolledOnly = searchParams.get("enrolled") === "1";

                if (teacherSelf && ut === "teacher") {
                    const tids = await idsForActiveTeachers(tx, user.id, scope);
                    if (!tids.length) {
                        return {
                            courses: [] as Awaited<ReturnType<typeof tx.courses.findMany>>,
                            total: 0,
                        };
                    }
                    where = where
                        ? { AND: [where, { teacher_id: { in: tids } }] }
                        : { teacher_id: { in: tids } };
                } else if (enrolledOnly && ut === "student") {
                    const sids = await idsForActiveStudents(tx, user.id, scope);
                    const cids = await courseIdsForEnrolledStudents(tx, sids);
                    if (!cids.length) {
                        return {
                            courses: [] as Awaited<ReturnType<typeof tx.courses.findMany>>,
                            total: 0,
                        };
                    }
                    where = where ? { AND: [where, { id: { in: cids } }] } : { id: { in: cids } };
                }

                const [rows, count] = await Promise.all([
                    tx.courses.findMany({
                        where,
                        skip,
                        take: limit,
                        select: {
                            id: true,
                            title: true,
                            code: true,
                            status: true,
                            created_at: true,
                            institutes: { select: { name: true } },
                            teachers: {
                                select: {
                                    users: { select: { full_name: true } },
                                },
                            },
                            ...(enrollmentCounts
                                ? {
                                      _count: {
                                          select: {
                                              course_enrollments: {
                                                  where: {
                                                      enrollment_status: {
                                                          notIn: ["dropped", "failed", "suspended"],
                                                      },
                                                  },
                                              },
                                          },
                                      },
                                  }
                                : {}),
                        },
                        orderBy: { created_at: "desc" },
                    }),
                    tx.courses.count({ where }),
                ]);
                return { courses: rows, total: count };
            }
        );

        if (forbidden) {
            return errorResponse(
                "FORBIDDEN",
                "You do not have access to courses for that institute",
                undefined,
                403
            );
        }

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(courses, 200, {
            page,
            limit,
            total,
            totalPages,
        });

    } catch (error) {
        logger.error("courses_fetch_error", serializeError(error));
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
                "Only institute managers can create courses",
                undefined,
                403
            );
        }

        const body = await req.json();
        const validatedData = await createCourseSchema.parseAsync(body);

        const { teacher_id: teacherRef, ...rest } = validatedData;

        const newCourse = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            if (!instituteIdAllowed(scope, validatedData.institute_id)) {
                throw new Error("INSTITUTE_FORBIDDEN");
            }

            let teacherId: string | undefined;
            if (teacherRef) {
                const teacher = await tx.teachers.findFirst({
                    where: {
                        institute_id: validatedData.institute_id,
                        OR: [{ id: teacherRef }, { user_id: teacherRef }],
                    },
                    select: { id: true },
                });
                if (!teacher) {
                    throw new TeacherNotFoundError();
                }
                teacherId = teacher.id;
            }

            const createData: Prisma.coursesUncheckedCreateInput = {
                ...rest,
                teacher_id: teacherId,
                status: validatedData.status as course_status_enum,
                objectives: [],
                prerequisites: [],
                tags: [],
                co_teachers: [],
            };

            return tx.courses.create({
                data: createData,
                select: {
                    id: true,
                    title: true,
                    code: true,
                    status: true,
                    institute_id: true,
                    teacher_id: true,
                    created_at: true,
                },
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
        if (error instanceof TeacherNotFoundError) {
            return errorResponse("INVALID_TEACHER", error.message, undefined, 400);
        }
        if (error instanceof Error && error.message === "INSTITUTE_FORBIDDEN") {
            return errorResponse(
                "FORBIDDEN",
                "You cannot create courses for this institute",
                undefined,
                403
            );
        }
        logger.error("course_creation_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
