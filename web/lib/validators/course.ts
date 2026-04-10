import { z } from "zod";

export const createCourseSchema = z.object({
    title: z.string().min(3, "Title must be at least 3 characters"),
    code: z.string().min(2, "Course code is required"),
    description: z.string().optional(),
    institute_id: z.string().uuid("Invalid institute ID"),
    teacher_id: z.string().uuid("Invalid teacher ID").optional(),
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

export const updateCourseSchema = createCourseSchema.partial();
