"use client";

import { useEffect, useState } from "react";
import { fetchDashboardTotals, type DashboardTotals } from "../model/dashboard.repository";

export function useDashboardHomeViewModel() {
    const [loading, setLoading] = useState(true);
    const [totals, setTotals] = useState<DashboardTotals>({
        users: 0,
        courses: 0,
        payments: 0,
        sessions: 0,
    });

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const t = await fetchDashboardTotals();
                if (!cancelled) setTotals(t);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    return { loading, totals };
}
