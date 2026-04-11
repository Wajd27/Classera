import type { Prisma } from "@prisma/client";
import { resolveInstituteScope } from "@/lib/institute-scope";
import { isManagerLike, teacherTeachesCourse } from "@/lib/teacher-student-scope";

/** Course row when the user may add/remove enrollments (manager or teacher of this course). */
export async function resolveCourseForEnrollmentManagement(
    tx: Prisma.TransactionClient,
    user: { id: string; user_type?: string | null },
    courseId: string
): Promise<{ id: string; institute_id: string } | null> {
    const scope = await resolveInstituteScope(tx, user);
    if (scope.kind === "none") {
        return null;
    }

    const where: Prisma.coursesWhereInput =
        scope.kind === "all"
            ? { id: courseId }
            : { id: courseId, institute_id: { in: scope.ids } };

    const course = await tx.courses.findFirst({
        where,
        select: { id: true, institute_id: true },
    });
    if (!course) {
        return null;
    }

    const ut = user.user_type ?? "";
    if (isManagerLike(ut)) {
        return course;
    }
    if (ut === "teacher") {
        const ok = await teacherTeachesCourse(tx, user.id, scope, courseId);
        return ok ? course : null;
    }
    return null;
}
