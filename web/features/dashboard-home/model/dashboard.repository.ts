import type { PaginatedPayload } from "@/features/shared/model/api-types";

export type DashboardTotals = {
    users: number;
    courses: number;
    payments: number;
    sessions: number;
};

export async function fetchDashboardTotals(): Promise<DashboardTotals> {
    const [u, c, p, s] = await Promise.all([
        fetch("/api/users?page=1&limit=1").then((r) => r.json()),
        fetch("/api/courses?page=1&limit=1").then((r) => r.json()),
        fetch("/api/payments?page=1&limit=1").then((r) => r.json()),
        fetch("/api/sessions?page=1&limit=1").then((r) => r.json()),
    ]);
    return {
        users: (u as PaginatedPayload<unknown[]>).pagination?.total ?? 0,
        courses: (c as PaginatedPayload<unknown[]>).pagination?.total ?? 0,
        payments: (p as PaginatedPayload<unknown[]>).pagination?.total ?? 0,
        sessions: (s as PaginatedPayload<unknown[]>).pagination?.total ?? 0,
    };
}
