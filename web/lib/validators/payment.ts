import { z } from "zod";

export const createPaymentSchema = z.object({
    student_id: z.string().uuid("Invalid student ID"),
    amount: z.number().min(0, "Amount must be positive"),
    payment_date: z.string().transform((str) => new Date(str)),
    payment_method: z.enum(["cash", "card", "bank_transfer"]).default("cash"),
    /** Maps to `student_payments.payment_status` (varchar in DB). */
    payment_status: z
        .enum(["pending", "partial", "paid", "refunded", "waived"])
        .default("pending"),
    transaction_id: z.string().uuid("Invalid transaction ID").optional(),
    notes: z.string().optional(),
    description: z.string().optional(),
    course_id: z.string().uuid("Invalid course ID").optional(),
    currency: z.string().length(3).optional(),
});

export const updatePaymentSchema = createPaymentSchema.partial();
