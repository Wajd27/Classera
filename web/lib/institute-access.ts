import { prisma } from "@/lib/db";

/** Whether the user may treat `instituteId` as their current tenant (switcher / preference). */
export async function userCanAccessInstitute(
    userId: string,
    userType: string | null | undefined,
    instituteId: string
): Promise<boolean> {
    const ut = userType ?? "";
    if (ut === "institute_manager") {
        const m = await prisma.institute_managers.findFirst({
            where: {
                user_id: userId,
                institute_id: instituteId,
                is_active: true,
            },
        });
        return !!m;
    }
    if (ut === "super_admin") {
        const m = await prisma.institute_managers.findFirst({
            where: {
                user_id: userId,
                institute_id: instituteId,
                is_active: true,
            },
        });
        if (m) return true;
        const i = await prisma.institutes.findFirst({
            where: { id: instituteId, is_active: true },
        });
        return !!i;
    }
    return false;
}
