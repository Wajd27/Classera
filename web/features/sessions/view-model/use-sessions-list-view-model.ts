"use client";

import { useEffect, useMemo, useState } from "react";
import { listSessions } from "../model/sessions.repository";
import type { SessionRow } from "../model/sessions.types";

export function useSessionsListViewModel() {
    const [rows, setRows] = useState<SessionRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<string>("all");

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const data = await listSessions();
                if (!cancelled) setRows(data);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const filtered = useMemo(() => {
        if (statusFilter === "all") return rows;
        return rows.filter((r) => (r.status ?? "scheduled") === statusFilter);
    }, [rows, statusFilter]);

    return { rows, loading, statusFilter, setStatusFilter, filtered };
}
