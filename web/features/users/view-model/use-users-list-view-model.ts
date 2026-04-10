"use client";

import { useEffect, useState } from "react";
import { listUsers } from "../model/users.repository";
import type { UserRow } from "../model/users.types";

export function useUsersListViewModel() {
    const [rows, setRows] = useState<UserRow[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const data = await listUsers();
                if (!cancelled) setRows(data);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    return { rows, loading };
}
