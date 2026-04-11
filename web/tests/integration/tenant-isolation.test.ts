import { afterAll, beforeAll, describe, expect, it } from "vitest";
import prisma from "@/lib/db";
import { instituteIdAllowed, resolveInstituteScope } from "@/lib/institute-scope";

/**
 * Runs in CI (PostgreSQL service) or locally when explicitly enabled.
 * Uses disposable rows keyed by a unique suffix; cleans up in `afterAll`.
 */
const allow =
    process.env.CI === "true" || process.env.RUN_INTEGRATION_TESTS === "1";

describe.skipIf(!allow)("tenant isolation (PostgreSQL + Prisma)", () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    let instituteAId: string | undefined;
    let instituteBId: string | undefined;
    let managerUserId: string | undefined;
    let courseAId: string | undefined;
    let courseBId: string | undefined;

    beforeAll(async () => {
        if (!process.env.DATABASE_URL) {
            throw new Error("DATABASE_URL is required for integration tests");
        }

        const [instA, instB, manager] = await prisma.$transaction([
            prisma.institutes.create({
                data: {
                    name: `ITest Institute A ${suffix}`,
                    slug: `itest-a-${suffix}`,
                },
            }),
            prisma.institutes.create({
                data: {
                    name: `ITest Institute B ${suffix}`,
                    slug: `itest-b-${suffix}`,
                },
            }),
            prisma.users.create({
                data: {
                    email: `itest-mgr-${suffix}@example.test`,
                    password_hash: "integration-test-placeholder-hash",
                    full_name: "Integration Test Manager",
                    user_type: "institute_manager",
                },
            }),
        ]);

        instituteAId = instA.id;
        instituteBId = instB.id;
        managerUserId = manager.id;

        await prisma.institute_managers.create({
            data: {
                user_id: managerUserId,
                institute_id: instituteAId,
                is_primary: true,
                is_active: true,
            },
        });

        const [cA, cB] = await prisma.$transaction([
            prisma.courses.create({
                data: {
                    institute_id: instituteAId,
                    title: `itest-course-a-${suffix}`,
                    objectives: [],
                    prerequisites: [],
                    tags: [],
                },
            }),
            prisma.courses.create({
                data: {
                    institute_id: instituteBId,
                    title: `itest-course-b-${suffix}`,
                    objectives: [],
                    prerequisites: [],
                    tags: [],
                },
            }),
        ]);

        courseAId = cA.id;
        courseBId = cB.id;
    });

    afterAll(async () => {
        const instIds = [instituteAId, instituteBId].filter(Boolean) as string[];
        if (instIds.length) {
            await prisma.institutes
                .deleteMany({ where: { id: { in: instIds } } })
                .catch(() => undefined);
        }
        if (managerUserId) {
            await prisma.users
                .deleteMany({ where: { id: managerUserId } })
                .catch(() => undefined);
        }
        await prisma.$disconnect();
    });

    it("resolves institute_manager scope to only managed institutes", async () => {
        const scope = await prisma.$transaction((tx) =>
            resolveInstituteScope(tx, {
                id: managerUserId!,
                user_type: "institute_manager",
            })
        );

        expect(scope.kind).toBe("ids");
        if (scope.kind === "ids") {
            expect(scope.ids).toHaveLength(1);
            expect(scope.ids[0]).toBe(instituteAId!);
        }
    });

    it("rejects cross-tenant institute_id filter (instituteIdAllowed)", async () => {
        const scope = await prisma.$transaction((tx) =>
            resolveInstituteScope(tx, {
                id: managerUserId!,
                user_type: "institute_manager",
            })
        );

        expect(instituteIdAllowed(scope, instituteAId!)).toBe(true);
        expect(instituteIdAllowed(scope, instituteBId!)).toBe(false);
    });

    it("lists only courses in scoped institutes (API-style findMany)", async () => {
        const rows = await prisma.$transaction(async (tx) => {
            const scope = await resolveInstituteScope(tx, {
                id: managerUserId!,
                user_type: "institute_manager",
            });
            if (scope.kind !== "ids") {
                throw new Error(`expected scope.ids, got ${scope.kind}`);
            }
            return tx.courses.findMany({
                where: {
                    institute_id: { in: scope.ids },
                    id: { in: [courseAId!, courseBId!] },
                },
                select: { id: true, institute_id: true },
            });
        });

        expect(rows).toHaveLength(1);
        expect(rows[0].id).toBe(courseAId!);
        expect(rows[0].institute_id).toBe(instituteAId!);
    });
});
