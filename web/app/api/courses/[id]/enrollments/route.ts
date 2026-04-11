import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { createCourseEnrollmentSchema } from "@/lib/validators/enrollment";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";
import { resolveCourseForEnrollmentManagement } from "@/lib/course-enrollment-access";
import type { enrollment_status_enum } from "@prisma/client";
import { logger, serializeError } from "@/lib/logger";

export const dynamic = "force-dynamic";

const BLOCKING: enrollment_status_enum[] = ["enrolled", "in_progress", "completed"];

function isBlockingStatus(status: enrollment_status_enum | null | undefined): boolean {
    if (status == null) {
        return true;
    }
    return BLOCKING.includes(status);
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const { searchParams } = new URL(req.url);
        if (searchParams.get("candidates") !== "1") {
            return errorResponse(
                "BAD_REQUEST",
                "Use ?candidates=1 to list students available to enroll",
                undefined,
                400
            );
        }

        const candidates = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const course = await resolveCourseForEnrollmentManagement(tx, user, params.id);
            if (!course) {
                return null;
            }

            const activeEnrollments = await tx.course_enrollments.findMany({
                where: {
                    course_id: params.id,
                    enrollment_status: { in: BLOCKING },
                },
                select: { student_id: true },
            });
            const takenIds = [...new Set(activeEnrollments.map((e) => e.student_id))];

            const whereStudents: Prisma.studentsWhereInput = {
                institute_id: course.institute_id,
                is_active: true,
                ...(takenIds.length ? { id: { notIn: takenIds } } : {}),
            };

            const rows = await tx.students.findMany({
                where: whereStudents,
                select: {
                    id: true,
                    users_students_user_idTousers: {
                        select: { full_name: true, email: true },
                    },
                },
                orderBy: { created_at: "asc" },
                take: 500,
            });

            return rows.map((r) => ({
                id: r.id,
                full_name: r.users_students_user_idTousers?.full_name ?? "—",
                email: r.users_students_user_idTousers?.email ?? "",
            }));
        });

        if (candidates === null) {
            return errorResponse("FORBIDDEN", "You cannot manage enrollments for this course", undefined, 403);
        }

        return successResponse(candidates);
    } catch (error) {
        logger.error("enrollment_candidates_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const body = await req.json();
        const validated = await createCourseEnrollmentSchema.parseAsync(body);

        const result = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const course = await resolveCourseForEnrollmentManagement(tx, user, params.id);
            if (!course) {
                return { error: "FORBIDDEN" as const };
            }

            const student = await tx.students.findFirst({
                where: {
                    id: validated.student_id,
                    institute_id: course.institute_id,
                    is_active: true,
                },
                select: { id: true },
            });
            if (!student) {
                return { error: "STUDENT_NOT_FOUND" as const };
            }

            const existing = await tx.course_enrollments.findFirst({
                where: {
                    course_id: params.id,
                    student_id: validated.student_id,
                },
                select: { id: true, enrollment_status: true },
            });

            if (existing && isBlockingStatus(existing.enrollment_status)) {
                return { error: "ALREADY_ENROLLED" as const };
            }

            if (existing) {
                const updated = await tx.course_enrollments.update({
                    where: { id: existing.id },
                    data: {
                        enrollment_status: "enrolled",
                        dropped_at: null,
                    },
                    select: {
                        id: true,
                        student_id: true,
                        course_id: true,
                        enrollment_status: true,
                    },
                });
                return { enrollment: updated };
            }

            const created = await tx.course_enrollments.create({
                data: {
                    course_id: params.id,
                    student_id: validated.student_id,
                },
                select: {
                    id: true,
                    student_id: true,
                    course_id: true,
                    enrollment_status: true,
                },
            });
            return { enrollment: created };
        });

        if (result.error === "FORBIDDEN") {
            return errorResponse("FORBIDDEN", "You cannot manage enrollments for this course", undefined, 403);
        }
        if (result.error === "STUDENT_NOT_FOUND") {
            return errorResponse(
                "NOT_FOUND",
                "Student not found in this institute or inactive",
                undefined,
                404
            );
        }
        if (result.error === "ALREADY_ENROLLED") {
            return errorResponse(
                "CONFLICT",
                "This student is already enrolled in this course",
                undefined,
                409
            );
        }

        return successResponse(
            { message: "Student enrolled", enrollment: result.enrollment },
            201
        );
    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }
        logger.error("enrollment_create_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
