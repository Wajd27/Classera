import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

function preferenceInstituteId(preferences: Prisma.JsonValue | null | undefined): string | null {
    if (!preferences || typeof preferences !== "object" || Array.isArray(preferences)) {
        return null;
    }
    const raw = (preferences as Record<string, unknown>).current_institute_id;
    return typeof raw === "string" && raw.length > 0 ? raw : null;
}

/**
 * Resolves the active institute for APIs and session (`institute_id`).
 * Honors `users.preferences.current_institute_id` when valid for the user's role.
 */
export async function resolveInstituteIdForUser(
    userId: string,
    userType: string
): Promise<string | null> {
    const user = await prisma.users.findUnique({
        where: { id: userId },
        select: { preferences: true },
    });
    const prefId = preferenceInstituteId(user?.preferences);

    if (userType === "institute_manager") {
        if (prefId) {
            const allowed = await prisma.institute_managers.findFirst({
                where: {
                    user_id: userId,
                    institute_id: prefId,
                    is_active: true,
                },
            });
            if (allowed) return prefId;
        }
        const mgr = await prisma.institute_managers.findFirst({
            where: { user_id: userId, is_active: true },
            orderBy: [{ is_primary: "desc" }, { assigned_at: "asc" }],
        });
        return mgr?.institute_id ?? null;
    }
    if (userType === "teacher") {
        const t = await prisma.teachers.findFirst({
            where: { user_id: userId, is_active: true },
            orderBy: { created_at: "asc" },
        });
        return t?.institute_id ?? null;
    }
    if (userType === "student") {
        const s = await prisma.students.findFirst({
            where: { user_id: userId, is_active: true },
            orderBy: { created_at: "asc" },
        });
        return s?.institute_id ?? null;
    }
    if (userType === "super_admin") {
        if (prefId) {
            const asManager = await prisma.institute_managers.findFirst({
                where: {
                    user_id: userId,
                    institute_id: prefId,
                    is_active: true,
                },
            });
            if (asManager) return prefId;
            const inst = await prisma.institutes.findFirst({
                where: { id: prefId, is_active: true },
            });
            if (inst) return prefId;
        }
        const asManager = await prisma.institute_managers.findFirst({
            where: { user_id: userId, is_active: true },
            orderBy: [{ is_primary: "desc" }, { assigned_at: "asc" }],
        });
        if (asManager) return asManager.institute_id;
        const inst = await prisma.institutes.findFirst({
            where: { is_active: true },
            orderBy: { created_at: "asc" },
        });
        return inst?.id ?? null;
    }
    return null;
}
