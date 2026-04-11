import { describe, expect, it, vi } from "vitest";
import {
    instituteIdAllowed,
    resolveInstituteScope,
    usersWhereForInstituteIds,
} from "./institute-scope";

const idA = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const idB = "bbbbbbbb-cccc-dddd-eeee-ffffffffffff";

describe("instituteIdAllowed", () => {
    it("rejects none scope", () => {
        expect(instituteIdAllowed({ kind: "none" }, idA)).toBe(false);
    });

    it("allows all scope for any id", () => {
        expect(instituteIdAllowed({ kind: "all" }, idA)).toBe(true);
    });

    it("allows ids scope only when institute is listed", () => {
        expect(instituteIdAllowed({ kind: "ids", ids: [idA] }, idA)).toBe(true);
        expect(instituteIdAllowed({ kind: "ids", ids: [idA] }, idB)).toBe(false);
    });

    it("rejects when ids list is empty", () => {
        expect(instituteIdAllowed({ kind: "ids", ids: [] }, idA)).toBe(false);
    });
});

describe("usersWhereForInstituteIds", () => {
    it("builds OR across managers, teachers, and students", () => {
        const w = usersWhereForInstituteIds([idA]);
        expect(w.OR).toHaveLength(3);
        expect(JSON.stringify(w)).toContain(idA);
    });
});

function mockTx() {
    return {
        institute_managers: { findMany: vi.fn().mockResolvedValue([]) },
        teachers: { findMany: vi.fn().mockResolvedValue([]) },
        students: { findMany: vi.fn().mockResolvedValue([]) },
    };
}

describe("resolveInstituteScope", () => {
    it("returns all for super_admin without querying", async () => {
        const tx = mockTx();
        const scope = await resolveInstituteScope(tx as never, {
            id: "user-1",
            user_type: "super_admin",
        });
        expect(scope).toEqual({ kind: "all" });
        expect(tx.institute_managers.findMany).not.toHaveBeenCalled();
        expect(tx.teachers.findMany).not.toHaveBeenCalled();
        expect(tx.students.findMany).not.toHaveBeenCalled();
    });

    it("returns unique institute ids for institute_manager", async () => {
        const tx = mockTx();
        tx.institute_managers.findMany = vi
            .fn()
            .mockResolvedValue([{ institute_id: idA }, { institute_id: idA }, { institute_id: idB }]);

        const scope = await resolveInstituteScope(tx as never, {
            id: "mgr-1",
            user_type: "institute_manager",
        });
        expect(scope.kind).toBe("ids");
        if (scope.kind === "ids") {
            expect(scope.ids).toHaveLength(2);
            expect(scope.ids.sort()).toEqual([idA, idB].sort());
        }
    });

    it("returns none when manager has no rows", async () => {
        const tx = mockTx();
        tx.institute_managers.findMany = vi.fn().mockResolvedValue([]);

        const scope = await resolveInstituteScope(tx as never, {
            id: "mgr-1",
            user_type: "institute_manager",
        });
        expect(scope).toEqual({ kind: "none" });
    });

    it("returns ids for teacher from teachers table", async () => {
        const tx = mockTx();
        tx.teachers.findMany = vi.fn().mockResolvedValue([{ institute_id: idA }]);

        const scope = await resolveInstituteScope(tx as never, {
            id: "t-1",
            user_type: "teacher",
        });
        expect(scope).toEqual({ kind: "ids", ids: [idA] });
    });

    it("returns ids for student from students table", async () => {
        const tx = mockTx();
        tx.students.findMany = vi.fn().mockResolvedValue([{ institute_id: idB }]);

        const scope = await resolveInstituteScope(tx as never, {
            id: "s-1",
            user_type: "student",
        });
        expect(scope).toEqual({ kind: "ids", ids: [idB] });
    });

    it("returns none for unknown user_type", async () => {
        const tx = mockTx();
        const scope = await resolveInstituteScope(tx as never, {
            id: "x",
            user_type: "guest",
        });
        expect(scope).toEqual({ kind: "none" });
        expect(tx.institute_managers.findMany).not.toHaveBeenCalled();
    });

    it("treats null user_type as unknown", async () => {
        const tx = mockTx();
        const scope = await resolveInstituteScope(tx as never, { id: "x", user_type: null });
        expect(scope).toEqual({ kind: "none" });
    });
});
