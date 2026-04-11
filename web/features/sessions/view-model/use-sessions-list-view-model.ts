"use client";

import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { listSessions, type SessionsListScope } from "../model/sessions.repository";
import type { SessionRow } from "../model/sessions.types";

function sessionsScopeFromUserType(userType?: string | null): SessionsListScope {
    const t = userType ?? "";
    if (t === "institute_manager" || t === "super_admin") {
        return "manager";
    }
    if (t === "teacher") {
        return "teacher";
    }
    return "student";
}

export function useSessionsListViewModel() {
    const { data: session, status } = useSession();
    const scope = sessionsScopeFromUserType(session?.user?.user_type);
    const [rows, setRows] = useState<SessionRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<string>("all");

    useEffect(() => {
        if (status === "loading") {
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const data = await listSessions(1, 200, scope);
                if (!cancelled) setRows(data);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [scope, status]);

    const filtered = useMemo(() => {
        if (statusFilter === "all") return rows;
        return rows.filter((r) => (r.status ?? "scheduled") === statusFilter);
    }, [rows, statusFilter]);

    return {
        rows,
        loading: status === "loading" || loading,
        statusFilter,
        setStatusFilter,
        filtered,
        scope,
    };
}
