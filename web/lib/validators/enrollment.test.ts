import { describe, it, expect } from "vitest";
import { patchEnrollmentGradesSchema } from "./enrollment";

describe("patchEnrollmentGradesSchema", () => {
    it("accepts partial numeric updates", async () => {
        const data = await patchEnrollmentGradesSchema.parseAsync({ current_grade: 88.5 });
        expect(data.current_grade).toBe(88.5);
        expect(data.final_grade).toBeUndefined();
    });

    it("maps empty letter to null", async () => {
        const data = await patchEnrollmentGradesSchema.parseAsync({ letter_grade: "" });
        expect(data.letter_grade).toBeNull();
    });

    it("leaves letter_grade unset when the key is omitted", async () => {
        const data = await patchEnrollmentGradesSchema.parseAsync({});
        expect(data.letter_grade).toBeUndefined();
    });
});
