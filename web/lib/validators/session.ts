import { z } from "zod";

export const createSessionSchema = z.object({
    course_id: z.string().uuid("Invalid course ID"),
    title: z.string().min(3, "Title must be at least 3 characters"),
    description: z.string().optional(),
    start_time: z.string().transform((str) => new Date(str)),
    end_time: z.string().transform((str) => new Date(str)),
    status: z
        .enum(["scheduled", "in_progress", "completed", "cancelled", "postponed"])
        .default("scheduled"),
    meeting_link: z.string().url("Invalid URL").optional().or(z.literal("")),
});

export const updateSessionSchema = createSessionSchema.partial();
