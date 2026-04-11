import { z } from "zod";

export const patchAttemptBodySchema = z
    .object({
        action: z.enum(["save", "submit"]),
        answers: z
            .array(
                z.object({
                    question_id: z.string().uuid(),
                    selected_option_id: z.string().max(32).optional(),
                    answer_text: z.string().max(20000).optional(),
                })
            )
            .optional(),
    })
    .strict();

export type PatchAttemptBody = z.infer<typeof patchAttemptBodySchema>;
