import type { PaginatedPayload } from "@/features/shared/model/api-types";

export type DashboardTotals = {
    users: number;
    courses: number;
    payments: number;
    sessions: number;
};

export type DashboardHomeRole = "manager" | "teacher" | "student";

export function dashboardHomeRole(userType?: string | null): DashboardHomeRole {
    const t = userType ?? "";
    if (t === "institute_manager" || t === "super_admin") {
        return "manager";
    }
    if (t === "teacher") {
        return "teacher";
    }
    return "student";
}

function totalFrom(json: unknown): number {
    return (json as PaginatedPayload<unknown[]>).pagination?.total ?? 0;
}

export async function fetchDashboardTotals(role: DashboardHomeRole): Promise<DashboardTotals> {
    if (role === "manager") {
        const [u, c, p, s] = await Promise.all([
            fetch("/api/users?page=1&limit=1").then((r) => r.json()),
            fetch("/api/courses?page=1&limit=1").then((r) => r.json()),
            fetch("/api/payments?page=1&limit=1").then((r) => r.json()),
            fetch("/api/sessions?page=1&limit=1").then((r) => r.json()),
        ]);
        return {
            users: totalFrom(u),
            courses: totalFrom(c),
            payments: totalFrom(p),
            sessions: totalFrom(s),
        };
    }

    if (role === "teacher") {
        const [c, s] = await Promise.all([
            fetch("/api/courses?page=1&limit=1&teacher_self=1").then((r) => r.json()),
            fetch("/api/sessions?page=1&limit=1&teacher_self=1").then((r) => r.json()),
        ]);
        return {
            users: 0,
            courses: totalFrom(c),
            payments: 0,
            sessions: totalFrom(s),
        };
    }

    const [c, p, s] = await Promise.all([
        fetch("/api/courses?page=1&limit=1&enrolled=1").then((r) => r.json()),
        fetch("/api/payments?page=1&limit=1").then((r) => r.json()),
        fetch("/api/sessions?page=1&limit=1&enrolled=1").then((r) => r.json()),
    ]);
    return {
        users: 0,
        courses: totalFrom(c),
        payments: totalFrom(p),
        sessions: totalFrom(s),
    };
}
