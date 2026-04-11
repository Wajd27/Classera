"use client";

import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { listPayments } from "../model/payments.repository";
import type { PaymentRow } from "../model/payments.types";

export function usePaymentsListViewModel() {
    const { data: session, status } = useSession();
    const [rows, setRows] = useState<PaymentRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<string>("all");

    useEffect(() => {
        if (status === "loading") {
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const data = await listPayments();
                if (!cancelled) setRows(data);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [status]);

    const filtered = useMemo(() => {
        if (statusFilter === "all") return rows;
        return rows.filter((r) => (r.payment_status ?? "") === statusFilter);
    }, [rows, statusFilter]);

    const totalPaid = useMemo(() => {
        return filtered
            .filter((r) => r.payment_status === "paid" || r.payment_status === "partial")
            .reduce((sum, r) => sum + Number(r.amount), 0);
    }, [filtered]);

    return {
        rows,
        loading: status === "loading" || loading,
        statusFilter,
        setStatusFilter,
        filtered,
        totalPaid,
        userType: session?.user?.user_type ?? "",
    };
}
