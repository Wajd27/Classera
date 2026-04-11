"use client";

import Link from "next/link";
import { StatsCard } from "@/components/dashboard/stats-card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, BookOpen, CreditCard, Calendar, Plus, CalendarPlus, ClipboardList } from "lucide-react";
import { useDashboardHomeViewModel } from "../view-model/use-dashboard-home-view-model";

export function DashboardHomeView() {
    const { loading, totals, role } = useDashboardHomeViewModel();

    if (loading) {
        return (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-28 rounded-xl" />
                ))}
            </div>
        );
    }

    const isManager = role === "manager";
    const isTeacher = role === "teacher";
    const isStudent = role === "student";

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground">
                    {isManager && "Overview of your institute"}
                    {isTeacher && "Your teaching schedule and courses"}
                    {isStudent && "Your enrollments and upcoming sessions"}
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {isManager && (
                    <StatsCard
                        title="Users"
                        value={totals.users}
                        icon={Users}
                        hint="All platform users visible to you"
                    />
                )}
                <StatsCard
                    title={isManager ? "Courses" : "My courses"}
                    value={totals.courses}
                    icon={BookOpen}
                    hint={!isManager ? "Courses you teach or are enrolled in" : undefined}
                />
                {(isManager || isStudent) && (
                    <StatsCard
                        title={isStudent ? "My payments" : "Payments"}
                        value={totals.payments}
                        icon={CreditCard}
                        hint={isStudent ? "Your fee records in this institute" : undefined}
                    />
                )}
                <StatsCard
                    title="Sessions"
                    value={totals.sessions}
                    icon={Calendar}
                    hint={
                        isTeacher
                            ? "Sessions for your courses"
                            : isStudent
                              ? "Sessions for your enrolled courses"
                              : undefined
                    }
                />
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-lg font-semibold">Quick actions</h2>
                <p className="mb-4 text-sm text-muted-foreground">
                    {isManager && "Common tasks for managers"}
                    {isTeacher && "Jump to your teaching tools"}
                    {isStudent && "Continue learning"}
                </p>
                <div className="flex flex-wrap gap-2">
                    {isManager && (
                        <>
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
                                href="/dashboard/sessions/new"
                                className={cn(buttonVariants({ size: "sm", variant: "outline" }), "inline-flex gap-1")}
                            >
                                <CalendarPlus className="size-4" />
                                New session
                            </Link>
                            <Link
                                href="/dashboard/payments/new"
                                className={cn(buttonVariants({ size: "sm", variant: "outline" }), "inline-flex gap-1")}
                            >
                                <CreditCard className="size-4" />
                                Record payment
                            </Link>
                        </>
                    )}
                    {isTeacher && (
                        <>
                            <Link
                                href="/dashboard/teaching/roster"
                                className={cn(buttonVariants({ size: "sm" }), "inline-flex gap-1")}
                            >
                                <ClipboardList className="size-4" />
                                Class rosters
                            </Link>
                            <Link
                                href="/dashboard/sessions/new"
                                className={cn(buttonVariants({ size: "sm", variant: "outline" }), "inline-flex gap-1")}
                            >
                                <CalendarPlus className="size-4" />
                                New session
                            </Link>
                        </>
                    )}
                    <Link
                        href="/dashboard/courses"
                        className={cn(
                            buttonVariants({ size: "sm", variant: isManager ? "outline" : "default" }),
                            !isManager && "inline-flex gap-1"
                        )}
                    >
                        {!isManager && <BookOpen className="size-4" />}
                        {isManager ? "All courses" : "My courses"}
                    </Link>
                    <Link
                        href="/dashboard/sessions"
                        className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                    >
                        Sessions
                    </Link>
                    {(isManager || isStudent) && (
                        <Link
                            href="/dashboard/payments"
                            className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                        >
                            {isStudent ? "My payments" : "Payments"}
                        </Link>
                    )}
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
