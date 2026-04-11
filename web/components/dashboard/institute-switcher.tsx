"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

type Row = { id: string; name: string };

export function InstituteSwitcher() {
    const router = useRouter();
    const [rows, setRows] = useState<Row[]>([]);
    const [value, setValue] = useState<string>("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch("/api/institute/managed", {
                    credentials: "include",
                });
                const json = await res.json();
                if (!res.ok || cancelled) return;
                const institutes = (json.data?.institutes ?? []) as Row[];
                const current = (json.data?.current_institute_id ?? "") as string;
                setRows(institutes);
                setValue(current);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    if (loading || rows.length <= 1) {
        return null;
    }

    async function onChange(next: string | null) {
        if (!next || next === value) return;
        const res = await fetch("/api/institute/current", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ institute_id: next }),
        });
        if (!res.ok) return;
        setValue(next);
        router.refresh();
    }

    return (
        <div className="flex items-center gap-2 border-b border-sidebar-border px-4 py-2">
            <Building2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <Select value={value} onValueChange={(v) => void onChange(v ?? null)}>
                <SelectTrigger className="h-9 flex-1 border-sidebar-border bg-sidebar text-sm">
                    <SelectValue placeholder="Institute" />
                </SelectTrigger>
                <SelectContent>
                    {rows.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                            {r.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
