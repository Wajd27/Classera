import { z } from "zod";

export const loginSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z
    .object({
        full_name: z.string().min(2, "Name must be at least 2 characters"),
        email: z.string().email("Invalid email address"),
        password: z.string().min(8, "Password must be at least 8 characters"),
        user_type: z
            .enum(["super_admin", "institute_manager", "teacher", "student"])
            .default("student"),
        institute_id: z.string().uuid("Invalid institute ID").optional(),
        /** When registering as manager without an existing institute, creates a new tenant. */
        institute_name: z.string().min(2).max(255).optional(),
        institute_slug: z.string().min(2).max(100).optional(),
    })
    .refine(
        (data) => {
            if (data.user_type === "institute_manager") {
                return !!(data.institute_id || data.institute_name);
            }
            return true;
        },
        {
            message: "institute_id or institute_name is required for institute managers",
            path: ["institute_name"],
        }
    );

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
