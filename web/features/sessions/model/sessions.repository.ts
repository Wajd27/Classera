import { apiErrorMessage } from "@/features/shared/model/api-error";
import type { SessionRow } from "./sessions.types";

export type SessionsListScope = "manager" | "teacher" | "student";
export async function listSessions(
    page = 1,
    limit = 200,
    scope: SessionsListScope = "manager"
): Promise<SessionRow[]> {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });
    if (scope === "teacher") {
        params.set("teacher_self", "1");
    }
    if (scope === "student") {
        params.set("enrolled", "1");
    }
    const res = await fetch(`/api/sessions?${params}`);
    const json = await res.json();
    return (json.data ?? []) as SessionRow[];
}

export async function createSession(body: Record<string, unknown>) {
    const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not create session") };
    }
    const session = json.data?.session ?? json.data;
    const id = session?.id as string | undefined;
    return { ok: true as const, sessionId: id };
}

export async function getSessionById(id: string) {
    const res = await fetch(`/api/sessions/${id}`);
    const json = await res.json();
    if (!res.ok) {
        return {
            ok: false as const,
            message: apiErrorMessage(json, "Session not found"),
            data: null as unknown,
        };
    }
    return { ok: true as const, data: json.data };
}

export async function updateSession(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/sessions/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not update session") };
    }
    return { ok: true as const };
}
