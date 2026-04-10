"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteUser, getUserById, updateUserActive } from "../model/users.repository";
import type { UserDetail } from "../model/users.types";

export function useUserDetailViewModel() {
    const params = useParams();
    const router = useRouter();
    const id = params.id as string;
    const [user, setUser] = useState<UserDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [active, setActive] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const u = await getUserById(id);
                if (!cancelled && u) {
                    setUser(u);
                    setActive(!!u.is_active);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [id]);

    const saveActive = useCallback(
        async (next: boolean) => {
            setSaving(true);
            try {
                const result = await updateUserActive(id, next);
                if (!result.ok) {
                    toast.error(result.message);
                    setActive(!next);
                    return;
                }
                setActive(next);
                toast.success("Updated");
            } finally {
                setSaving(false);
            }
        },
        [id]
    );

    const removeUser = useCallback(async () => {
        if (!confirm("Delete this user? This cannot be undone.")) return;
        const result = await deleteUser(id);
        if (!result.ok) {
            toast.error(result.message);
            return;
        }
        toast.success("User deleted");
        router.push("/dashboard/users");
        router.refresh();
    }, [id, router]);

    return {
        id,
        user,
        loading,
        saving,
        active,
        setActive,
        saveActive,
        removeUser,
    };
}
