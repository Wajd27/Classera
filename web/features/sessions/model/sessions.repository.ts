import type { SessionRow } from "./sessions.types";

export async function listSessions(page = 1, limit = 200): Promise<SessionRow[]> {
    const res = await fetch(`/api/sessions?page=${page}&limit=${limit}`);
    const json = await res.json();
    return (json.data ?? []) as SessionRow[];
}
