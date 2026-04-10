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

        const sessions = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.course_sessions.findMany({
                where: courseId ? { course_id: courseId } : undefined,
                skip,
                take: limit,
                include: {
                    courses: { select: { title: true, code: true } }
                },
                orderBy: { start_time: 'asc' }
            });
        });

        const total = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            return await tx.course_sessions.count({
                where: courseId ? { course_id: courseId } : undefined,
            });
        });

        const totalPages = Math.ceil(total / limit) || 1;
        return successResponse(sessions, 200, {
            page,
            limit,
            total,
            totalPages,
        });

    } catch (error) {
        console.error("Sessions fetch error:", error);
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
        const validatedData = await createSessionSchema.parseAsync(body);

        const courseInfo = await withRLSContext(user.id, user.user_type, async (tx: Prisma.TransactionClient) => {
            const course = await tx.courses.findUnique({
                where: { id: validatedData.course_id },
                select: { institute_id: true }
            });
            if (!course) return null;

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
        console.error("Session creation error:", error);
        return handleDatabaseError(error);
    }
}
