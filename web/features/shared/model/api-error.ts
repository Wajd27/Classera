import type { ApiErrorBody } from "./api-types";

export function apiErrorMessage(body: unknown, fallback: string): string {
    if (!body || typeof body !== "object") return fallback;
    const o = body as ApiErrorBody;
    if (o.error?.message) return o.error.message;
    if (typeof o.message === "string") return o.message;
    return fallback;
}
