import type { Prisma } from "@prisma/client";
import type { enrollment_status_enum } from "@prisma/client";
import type { InstituteScope } from "@/lib/institute-scope";

export function isManagerLike(userType: string | null | undefined): boolean {
    const t = userType ?? "";
    return t === "institute_manager" || t === "super_admin";
}

export async function idsForActiveTeachers(
    tx: Prisma.TransactionClient,
    userId: string,
    scope: InstituteScope
): Promise<string[]> {
    const where: Prisma.teachersWhereInput = {
        user_id: userId,
        is_active: true,
        ...(scope.kind === "ids" ? { institute_id: { in: scope.ids } } : {}),
    };
    const rows = await tx.teachers.findMany({ where, select: { id: true } });
    return rows.map((r) => r.id);
}

export async function idsForActiveStudents(
    tx: Prisma.TransactionClient,
    userId: string,
    scope: InstituteScope
): Promise<string[]> {
    const where: Prisma.studentsWhereInput = {
        user_id: userId,
        is_active: true,
        ...(scope.kind === "ids" ? { institute_id: { in: scope.ids } } : {}),
    };
    const rows = await tx.students.findMany({ where, select: { id: true } });
    return rows.map((r) => r.id);
}

/** Enrollment rows that still represent access to the course. */
const ENROLLMENT_EXCLUDED: enrollment_status_enum[] = ["dropped", "failed", "suspended"];

export async function courseIdsForEnrolledStudents(
    tx: Prisma.TransactionClient,
    studentIds: string[]
): Promise<string[]> {
    if (!studentIds.length) return [];
    const rows = await tx.course_enrollments.groupBy({
        by: ["course_id"],
        where: {
            student_id: { in: studentIds },
            enrollment_status: { notIn: ENROLLMENT_EXCLUDED },
        },
    });
    return rows.map((r) => r.course_id);
}

export async function studentEnrolledInCourse(
    tx: Prisma.TransactionClient,
    userId: string,
    scope: InstituteScope,
    courseId: string
): Promise<boolean> {
    const sids = await idsForActiveStudents(tx, userId, scope);
    if (!sids.length) return false;
    const row = await tx.course_enrollments.findFirst({
        where: {
            course_id: courseId,
            student_id: { in: sids },
            enrollment_status: { notIn: ENROLLMENT_EXCLUDED },
        },
        select: { id: true },
    });
    return !!row;
}

export async function teacherTeachesCourse(
    tx: Prisma.TransactionClient,
    userId: string,
    scope: InstituteScope,
    courseId: string
): Promise<boolean> {
    const tids = await idsForActiveTeachers(tx, userId, scope);
    if (!tids.length) return false;
    const parts: Prisma.coursesWhereInput[] = [{ id: courseId }, { teacher_id: { in: tids } }];
    if (scope.kind === "ids") {
        parts.push({ institute_id: { in: scope.ids } });
    }
    const course = await tx.courses.findFirst({
        where: parts.length === 1 ? parts[0]! : { AND: parts },
        select: { id: true },
    });
    return !!course;
}
