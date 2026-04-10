"use client";

import Link from "next/link";
import { StatsCard } from "@/components/dashboard/stats-card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, BookOpen, CreditCard, Calendar, Plus } from "lucide-react";
import { useDashboardHomeViewModel } from "../view-model/use-dashboard-home-view-model";

export function DashboardHomeView() {
    const { loading, totals } = useDashboardHomeViewModel();

    if (loading) {
        return (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-28 rounded-xl" />
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground">Overview of your institute</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatsCard title="Users" value={totals.users} icon={Users} hint="All platform users visible to you" />
                <StatsCard title="Courses" value={totals.courses} icon={BookOpen} />
                <StatsCard title="Payments" value={totals.payments} icon={CreditCard} />
                <StatsCard title="Sessions" value={totals.sessions} icon={Calendar} />
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-lg font-semibold">Quick actions</h2>
                <p className="mb-4 text-sm text-muted-foreground">Common tasks for managers</p>
                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/dashboard/users/new"
                        className={cn(buttonVariants({ size: "sm" }), "inline-flex gap-1")}
                    >
                        <Plus className="size-4" />
                        Add user
                    </Link>
                    <Link
                        href="/dashboard/courses/new"
                        className={cn(buttonVariants({ size: "sm", variant: "outline" }), "inline-flex gap-1")}
                    >
                        <Plus className="size-4" />
                        New course
                    </Link>
                    <Link
                        href="/dashboard/sessions"
                        className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                    >
                        View sessions
                    </Link>
                    <Link
                        href="/dashboard/payments"
                        className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                    >
                        View payments
                    </Link>
                </div>
            </div>

            <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">Recent activity</p>
                <p className="mt-1">
                    Activity feed will appear here as you add enrollments, sessions, and payments.
                </p>
            </div>
        </div>
    );
}
