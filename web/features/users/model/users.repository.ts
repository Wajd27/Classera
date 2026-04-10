import { apiErrorMessage } from "@/features/shared/model/api-error";
import type { UserDetail, UserRow } from "./users.types";

export async function listUsers(page = 1, limit = 200): Promise<UserRow[]> {
    const res = await fetch(`/api/users?page=${page}&limit=${limit}`);
    const json = await res.json();
    return (json.data ?? []) as UserRow[];
}

export async function getUserById(id: string): Promise<UserDetail | null> {
    const res = await fetch(`/api/users/${id}`);
    const json = await res.json();
    return (json.data ?? null) as UserDetail | null;
}

export async function updateUserActive(id: string, is_active: boolean) {
    const res = await fetch(`/api/users/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active }),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Update failed") };
    }
    return { ok: true as const };
}

export async function deleteUser(id: string) {
    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        return { ok: false as const, message: apiErrorMessage(json, "Delete failed") };
    }
    return { ok: true as const };
}
