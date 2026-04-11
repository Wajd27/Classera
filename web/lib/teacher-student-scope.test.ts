import { describe, expect, it } from "vitest";
import { isManagerLike } from "./teacher-student-scope";

describe("isManagerLike", () => {
    it("is true for institute_manager and super_admin", () => {
        expect(isManagerLike("institute_manager")).toBe(true);
        expect(isManagerLike("super_admin")).toBe(true);
    });

    it("is false for teacher, student, and unknown", () => {
        expect(isManagerLike("teacher")).toBe(false);
        expect(isManagerLike("student")).toBe(false);
        expect(isManagerLike("")).toBe(false);
        expect(isManagerLike(undefined)).toBe(false);
        expect(isManagerLike(null)).toBe(false);
    });
});
