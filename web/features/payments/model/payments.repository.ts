import { apiErrorMessage } from "@/features/shared/model/api-error";
import type { PaymentRow } from "./payments.types";

export type StudentOptionRow = {
    id: string;
    user_id: string;
    full_name: string;
    email: string;
};

export async function listPayments(page = 1, limit = 200): Promise<PaymentRow[]> {
    const res = await fetch(`/api/payments?page=${page}&limit=${limit}`);
    const json = await res.json();
    return (json.data ?? []) as PaymentRow[];
}

export async function listInstituteStudents(): Promise<{ students: StudentOptionRow[]; error: string | null }> {
    const res = await fetch("/api/institute/students");
    const json = await res.json();
    if (!res.ok) {
        return {
            students: [],
            error: apiErrorMessage(json, "Could not load students"),
        };
    }
    return { students: (json.data ?? []) as StudentOptionRow[], error: null };
}

export async function createPayment(body: Record<string, unknown>) {
    const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Could not record payment") };
    }
    return { ok: true as const };
}
