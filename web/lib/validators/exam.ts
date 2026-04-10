import { z } from "zod";

export const createExamSchema = z.object({
    course_id: z.string().uuid("Invalid course ID"),
    title: z.string().min(3, "Title must be at least 3 characters"),
    description: z.string().optional(),
    date: z.string().transform((str) => new Date(str)),
    duration_minutes: z.number().min(1, "Duration must be at least 1 minute"),
    total_marks: z.number().min(1, "Total marks must be at least 1"),
    passing_marks: z.number().min(1, "Passing marks must be at least 1"),
    status: z
        .enum(["draft", "published", "in_progress", "completed", "archived"])
        .optional()
        .default("draft"),
});

export const updateExamSchema = createExamSchema.partial();
