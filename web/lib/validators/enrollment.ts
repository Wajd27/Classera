import { z } from "zod";

export const createCourseEnrollmentSchema = z.object({
    student_id: z.string().uuid(),
});

/** Partial grade update for managers/teachers on an enrollment row. */
export const patchEnrollmentGradesSchema = z
    .object({
        current_grade: z.coerce.number().min(0).max(999.99).optional().nullable(),
        final_grade: z.coerce.number().min(0).max(999.99).optional().nullable(),
        letter_grade: z
            .union([z.string().trim().max(4), z.literal("")])
            .optional()
            .nullable()
            .transform((v) => {
                if (v === undefined) return undefined;
                if (v === "") return null;
                return v;
            }),
    })
    .strict();
