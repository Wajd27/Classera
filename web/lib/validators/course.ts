import { z } from "zod";

const optionalUuid = z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.string().uuid("Invalid teacher ID").optional()
);

export const createCourseSchema = z.object({
    title: z.string().min(3, "Title must be at least 3 characters"),
    code: z.string().min(2, "Course code is required"),
    description: z.string().optional(),
    institute_id: z.string().uuid("Invalid institute ID"),
    /** `teachers.id` for this institute; API resolves `users.id` to `teachers.id` when applicable. */
    teacher_id: z.string().min(1, "Teacher is required").uuid("Invalid teacher ID"),
    start_date: z.string().transform((str) => new Date(str)).optional(),
    end_date: z.string().transform((str) => new Date(str)).optional(),
    status: z
        .enum([
            "draft",
            "published",
            "in_progress",
            "completed",
            "archived",
            "cancelled",
        ])
        .default("draft"),
});

export const updateCourseSchema = createCourseSchema
    .partial()
    .extend({
        /** On update, omit or clear teacher with optional UUID. */
        teacher_id: optionalUuid,
    });
