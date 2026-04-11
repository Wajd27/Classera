import type { Prisma } from "@prisma/client";

/**
 * Tenant scope for API queries when PostgreSQL RLS is off or bypassed.
 * Mirrors the intent of `database/policies/rls_policies.sql`.
 */
export type InstituteScope =
    | { kind: "all" }
    | { kind: "none" }
    | { kind: "ids"; ids: string[] };

export async function resolveInstituteScope(
    tx: Prisma.TransactionClient,
    user: { id: string; user_type?: string | null }
): Promise<InstituteScope> {
    const t = user.user_type ?? "";
    if (t === "super_admin") {
        return { kind: "all" };
    }
    if (t === "institute_manager") {
        const rows = await tx.institute_managers.findMany({
            where: { user_id: user.id, is_active: true },
            select: { institute_id: true },
            orderBy: [{ is_primary: "desc" }, { assigned_at: "asc" }],
        });
        const ids = [...new Set(rows.map((r) => r.institute_id))];
        return ids.length ? { kind: "ids", ids } : { kind: "none" };
    }
    if (t === "teacher") {
        const rows = await tx.teachers.findMany({
            where: { user_id: user.id, is_active: true },
            select: { institute_id: true },
        });
        const ids = [...new Set(rows.map((r) => r.institute_id))];
        return ids.length ? { kind: "ids", ids } : { kind: "none" };
    }
    if (t === "student") {
        const rows = await tx.students.findMany({
            where: { user_id: user.id, is_active: true },
            select: { institute_id: true },
        });
        const ids = [...new Set(rows.map((r) => r.institute_id))];
        return ids.length ? { kind: "ids", ids } : { kind: "none" };
    }
    return { kind: "none" };
}

export function instituteIdAllowed(scope: InstituteScope, instituteId: string): boolean {
    if (scope.kind === "all") {
        return true;
    }
    if (scope.kind === "none") {
        return false;
    }
    return scope.ids.includes(instituteId);
}

/** Users tied to at least one of the institutes (managers, teachers, students). */
export function usersWhereForInstituteIds(instituteIds: string[]): Prisma.usersWhereInput {
    return {
        OR: [
            {
                institute_managers_institute_managers_user_idTousers: {
                    some: { institute_id: { in: instituteIds }, is_active: true },
                },
            },
            {
                teachers: {
                    some: { institute_id: { in: instituteIds }, is_active: true },
                },
            },
            {
                students_students_user_idTousers: {
                    some: { institute_id: { in: instituteIds }, is_active: true },
                },
            },
        ],
    };
}
