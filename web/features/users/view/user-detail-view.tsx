"use client";

import Link from "next/link";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useUserDetailViewModel } from "../view-model/use-user-detail-view-model";

export function UserDetailView() {
    const { user, loading, saving, active, setActive, saveActive, removeUser } =
        useUserDetailViewModel();

    if (loading || !user) {
        return <p className="text-muted-foreground">{loading ? "Loading…" : "User not found"}</p>;
    }

    return (
        <div className="mx-auto max-w-xl space-y-6">
            <div>
                <Link href="/dashboard/users" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2")}>
                    ← Users
                </Link>
                <h1 className="text-3xl font-bold tracking-tight">{user.full_name}</h1>
                <p className="text-muted-foreground">{user.email}</p>
            </div>
            <div className="space-y-4 rounded-xl border border-border bg-card p-6">
                <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary" className="capitalize">
                        {user.user_type.replace("_", " ")}
                    </Badge>
                    {user.is_active ? <Badge>Active</Badge> : <Badge variant="outline">Inactive</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">
                    Joined {user.created_at ? format(new Date(user.created_at), "PPP") : "—"}
                </p>
                <div className="flex items-center gap-3 border-t border-border pt-4">
                    <Switch
                        id="active"
                        checked={active}
                        disabled={saving}
                        onCheckedChange={(v) => {
                            setActive(v);
                            void saveActive(v);
                        }}
                    />
                    <Label htmlFor="active">Account active</Label>
                </div>
                <div className="flex gap-2 pt-4">
                    <Button type="button" variant="destructive" onClick={() => void removeUser()}>
                        Delete user
                    </Button>
                </div>
            </div>
        </div>
    );
}
