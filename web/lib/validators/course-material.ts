import { z } from "zod";

export const materialTypeSchema = z.enum([
    "video",
    "pdf",
    "slides",
    "document",
    "audio",
    "link",
    "other",
]);
