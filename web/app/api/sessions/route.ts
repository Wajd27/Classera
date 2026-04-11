import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { createSessionSchema } from "@/lib/validators/session";
import { z } from "zod";
import { Prisma, session_status_enum } from "@prisma/client";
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
    studentEnrolledInCourse,
    teacherTeachesCourse,
} from "@/lib/teacher-student-scope";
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
        const ut = user.user_type ?? "";
        const teacherSelf = searchParams.get("teacher_self") === "1";
        const enrolledOnly = searchParams.get("enrolled") === "1";

        const { sessions, total } = await withRLSContext(
            user.id,
            user.user_type,
            async (tx: Prisma.TransactionClient) => {
                const scope = await resolveInstituteScope(tx, user);
                if (scope.kind === "none") {
                    return {
                        sessions: [] as Awaited<ReturnType<typeof tx.course_sessions.findMany>>,
                        total: 0,
                    };
                }

                if (courseId && ut === "student") {
                    const ok = await studentEnrolledInCourse(tx, user.id, scope, courseId);
                    if (!ok) {
                        return {
                            sessions: [] as Awaited<ReturnType<typeof tx.course_sessions.findMany>>,
                            total: 0,
                        };
                    }
                }
                if (courseId && ut === "teacher") {
                    const ok = await teacherTeachesCourse(tx, user.id, scope, courseId);
                    if (!ok) {
                        return {
                            sessions: [] as Awaited<ReturnType<typeof tx.course_sessions.findMany>>,
                            total: 0,
                        };
                    }
                }

                const parts: Prisma.course_sessionsWhereInput[] = [];
                if (scope.kind === "ids") {
                    parts.push({ institute_id: { in: scope.ids } });
                }
                if (courseId) {
                    parts.push({ course_id: courseId });
                }
                if (teacherSelf && ut === "teacher") {
                    const tids = await idsForActiveTeachers(tx, user.id, scope);
                    if (!tids.length) {
                        return {
                            sessions: [] as Awaited<ReturnType<typeof tx.course_sessions.findMany>>,
                            total: 0,
                        };
                    }
                    parts.push({ courses: { teacher_id: { in: tids } } });
                } else if (enrolledOnly && ut === "student") {
                    const sids = await idsForActiveStudents(tx, user.id, scope);
                    const cids = await courseIdsForEnrolledStudents(tx, sids);
                    if (!cids.length) {
                        return {
                            sessions: [] as Awaited<ReturnType<typeof tx.course_sessions.findMany>>,
                            total: 0,
                        };
                    }
                    parts.push({ course_id: { in: cids } });
                }
                const where: Prisma.course_sessionsWhereInput | undefined =
                    parts.length === 0 ? undefined : parts.length === 1 ? parts[0]! : { AND: parts };

                const [rows, count] = await Promise.all([
                    tx.course_sessions.findMany({
                        where,
                        skip,
                        take: limit,
                        include: {
                            courses: { select: { title: true, code: true } },
                        },
                        orderBy: { start_time: "asc" },
                    }),
                    tx.course_sessions.count({ where }),
                ]);
                return { sessions: rows, total: count };
            }
        );

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(sessions, 200, {
            page,
            limit,
            total,
            totalPages,
        });

    } catch (error) {
        logger.error("sessions_fetch_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

export async function POST(req: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        if (user.user_type === "student") {
            return errorResponse(
                "FORBIDDEN",
                "Students cannot create sessions",
                undefined,
                403
            );
        }

        const body = await req.json();
        const validatedData = await createSessionSchema.parseAsync(body);

        const courseInfo = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const scope = await resolveInstituteScope(tx, user);
            const course = await tx.courses.findUnique({
                where: { id: validatedData.course_id },
                select: { institute_id: true },
            });
            if (!course || !instituteIdAllowed(scope, course.institute_id)) {
                return null;
            }

            if (user.user_type === "teacher") {
                const teaches = await teacherTeachesCourse(tx, user.id, scope, validatedData.course_id);
                if (!teaches) {
                    return null;
                }
            }

            const lastSession = await tx.course_sessions.findFirst({
                where: { course_id: validatedData.course_id },
                orderBy: { session_number: 'desc' },
                select: { session_number: true }
            });

            return {
                institute_id: course.institute_id,
                session_number: (lastSession?.session_number || 0) + 1
            };
        });

        if (!courseInfo) {
            return errorResponse("NOT_FOUND", "Course not found", undefined, 404);
        }

        const { meeting_link, status, start_time, ...restData } = validatedData;
        const scheduled_date = new Date(start_time);
        scheduled_date.setHours(0, 0, 0, 0);

        const createData: Prisma.course_sessionsUncheckedCreateInput = {
            ...restData,
            institute_id: courseInfo.institute_id,
            session_number: courseInfo.session_number,
            scheduled_date,
            start_time,
            topics: [],
            dial_in_numbers: [],
            materials_urls: [],
            co_instructors: [],
            ...(meeting_link && { meeting_url: meeting_link }),
            status: status as session_status_enum
        };

        const newSession = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.course_sessions.create({
                data: createData
            });
        });

        return successResponse(
            { message: "Session created successfully", session: newSession },
            201
        );

    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("session_creation_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
