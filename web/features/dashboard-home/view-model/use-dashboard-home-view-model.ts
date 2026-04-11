"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import {
    dashboardHomeRole,
    fetchDashboardTotals,
    type DashboardHomeRole,
    type DashboardTotals,
} from "../model/dashboard.repository";

export function useDashboardHomeViewModel() {
    const { data: session, status } = useSession();
    const [loading, setLoading] = useState(true);
    const [totals, setTotals] = useState<DashboardTotals>({
        users: 0,
        courses: 0,
        payments: 0,
        sessions: 0,
    });

    const role: DashboardHomeRole = dashboardHomeRole(session?.user?.user_type);

    useEffect(() => {
        if (status === "loading") {
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const t = await fetchDashboardTotals(role);
                if (!cancelled) setTotals(t);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [role, status]);

    return {
        loading: status === "loading" || loading,
        totals,
        role,
        userType: session?.user?.user_type ?? "",
    };
}
