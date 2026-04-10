"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNewUserViewModel } from "../view-model/use-new-user-view-model";

export function NewUserView() {
    const { sessionLoading, loading, role, setRole, form, setValue, onSubmit } = useNewUserViewModel();
    const {
        register,
        formState: { errors },
    } = form;

    if (sessionLoading) {
        return <p className="text-muted-foreground">Loading…</p>;
    }

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div>
                <Link href="/dashboard/users" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2")}>
                    ← Back
                </Link>
                <h1 className="text-3xl font-bold tracking-tight">Add user</h1>
                <p className="text-muted-foreground">Create a student or teacher in your institute</p>
            </div>
            <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-card p-6">
                <div className="space-y-2">
                    <Label>Role</Label>
                    <Select
                        value={role}
                        onValueChange={(v) => {
                            const t = v as "student" | "teacher";
                            setRole(t);
                            setValue("user_type", t);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="student">Student</SelectItem>
                            <SelectItem value="teacher">Teacher</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="full_name">Full name</Label>
                    <Input id="full_name" {...register("full_name")} />
                    {errors.full_name && (
                        <p className="text-sm text-destructive">{errors.full_name.message}</p>
                    )}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" {...register("email")} />
                    {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="password">Temporary password</Label>
                    <Input id="password" type="password" {...register("password")} />
                    {errors.password && (
                        <p className="text-sm text-destructive">{errors.password.message}</p>
                    )}
                </div>
                <Button type="submit" disabled={loading}>
                    {loading ? "Creating…" : "Create user"}
                </Button>
            </form>
        </div>
    );
}
