import { afterAll, beforeAll, describe, expect, it } from "vitest";
import prisma from "@/lib/db";
import { resolveInstituteScope, usersWhereForInstituteIds } from "@/lib/institute-scope";

const allow =
    process.env.CI === "true" || process.env.RUN_INTEGRATION_TESTS === "1";

describe.skipIf(!allow)("users directory scope (PostgreSQL + Prisma)", () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    let instituteAId: string | undefined;
    let instituteBId: string | undefined;
    let managerUserId: string | undefined;
    let otherUserId: string | undefined;

    beforeAll(async () => {
        if (!process.env.DATABASE_URL) {
            throw new Error("DATABASE_URL is required for integration tests");
        }

        const [instA, instB, mgr, other] = await prisma.$transaction([
            prisma.institutes.create({
                data: {
                    name: `ITest Users A ${suffix}`,
                    slug: `itest-users-a-${suffix}`,
                },
            }),
            prisma.institutes.create({
                data: {
                    name: `ITest Users B ${suffix}`,
                    slug: `itest-users-b-${suffix}`,
                },
            }),
            prisma.users.create({
                data: {
                    email: `itest-users-mgr-${suffix}@example.test`,
                    password_hash: "x",
                    full_name: "Users Test Manager",
                    user_type: "institute_manager",
                },
            }),
            prisma.users.create({
                data: {
                    email: `itest-users-other-${suffix}@example.test`,
                    password_hash: "x",
                    full_name: "Other Institute User",
                    user_type: "institute_manager",
                },
            }),
        ]);

        instituteAId = instA.id;
        instituteBId = instB.id;
        managerUserId = mgr.id;
        otherUserId = other.id;

        await prisma.institute_managers.createMany({
            data: [
                {
                    user_id: managerUserId!,
                    institute_id: instituteAId!,
                    is_primary: true,
                    is_active: true,
                },
                {
                    user_id: otherUserId!,
                    institute_id: instituteBId!,
                    is_primary: true,
                    is_active: true,
                },
            ],
        });
    });

    afterAll(async () => {
        const ids = [instituteAId, instituteBId].filter(Boolean) as string[];
        if (ids.length) {
            await prisma.institutes
                .deleteMany({ where: { id: { in: ids } } })
                .catch(() => undefined);
        }
        if (managerUserId) {
            await prisma.users.deleteMany({ where: { id: managerUserId } }).catch(() => undefined);
        }
        if (otherUserId) {
            await prisma.users.deleteMany({ where: { id: otherUserId } }).catch(() => undefined);
        }
        await prisma.$disconnect();
    });

    it("manager A does not list manager B in usersWhere-scoped query", async () => {
        const count = await prisma.$transaction(async (tx) => {
            const scope = await resolveInstituteScope(tx, {
                id: managerUserId!,
                user_type: "institute_manager",
            });
            if (scope.kind !== "ids") throw new Error("expected ids scope");
            const where = usersWhereForInstituteIds(scope.ids);
            return tx.users.count({
                where: {
                    AND: [where, { id: otherUserId! }],
                },
            });
        });
        expect(count).toBe(0);
    });
});
