import type { PaymentRow } from "./payments.types";

export async function listPayments(page = 1, limit = 200): Promise<PaymentRow[]> {
    const res = await fetch(`/api/payments?page=${page}&limit=${limit}`);
    const json = await res.json();
    return (json.data ?? []) as PaymentRow[];
}
