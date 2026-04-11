"use client";

import Link from "next/link";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { CalendarPlus } from "lucide-react";
import { useSessionsListViewModel } from "../view-model/use-sessions-list-view-model";

function formatTime(t: string) {
    try {
        const d = new Date(t);
        return format(d, "HH:mm");
    } catch {
        return t;
    }
}

export function SessionsListView() {
    const { loading, statusFilter, setStatusFilter, filtered, scope } = useSessionsListViewModel();

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Sessions</h1>
                    <p className="text-muted-foreground">
                        {scope === "manager" && "Scheduled class meetings across your institutes"}
                        {scope === "teacher" && "Sessions for courses you teach"}
                        {scope === "student" && "Sessions for your enrolled courses"}
                    </p>
                </div>
                <div className="flex w-full flex-col gap-3 sm:max-w-xs">
                    {scope !== "student" && (
                        <Link
                            href="/dashboard/sessions/new"
                            className={cn(buttonVariants({ size: "sm" }), "inline-flex w-full gap-1.5 sm:w-auto")}
                        >
                            <CalendarPlus className="size-4" />
                            New session
                        </Link>
                    )}
                    <span className="text-sm text-muted-foreground">Filter by status</span>
                    <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "all")}>
                        <SelectTrigger className="w-full">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="scheduled">Scheduled</SelectItem>
                            <SelectItem value="in_progress">In progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                            <SelectItem value="postponed">Postponed</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-card">
                {loading ? (
                    <div className="space-y-2 p-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Course</TableHead>
                                <TableHead>Session</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Time</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                                {scope !== "student" && <TableHead className="w-[1%]">Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={scope === "student" ? 6 : 7}
                                        className="px-6 py-10 text-center text-muted-foreground"
                                    >
                                        <p className="text-sm">No sessions match this view.</p>
                                        {scope !== "student" ? (
                                            <Link
                                                href="/dashboard/sessions/new"
                                                className={cn(
                                                    buttonVariants({ size: "sm" }),
                                                    "mt-4 inline-flex"
                                                )}
                                            >
                                                Schedule a session
                                            </Link>
                                        ) : null}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filtered.map((s) => (
                                    <TableRow key={s.id}>
                                        <TableCell>
                                            <span className="font-medium">{s.courses?.title ?? "—"}</span>
                                            {s.courses?.code && (
                                                <span className="ml-1 text-muted-foreground">({s.courses.code})</span>
                                            )}
                                        </TableCell>
                                        <TableCell>{s.title}</TableCell>
                                        <TableCell>{format(new Date(s.scheduled_date), "PP")}</TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {formatTime(s.start_time)} – {formatTime(s.end_time)}
                                        </TableCell>
                                        <TableCell className="capitalize">{s.session_type}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="capitalize">
                                                {(s.status ?? "scheduled").replace("_", " ")}
                                            </Badge>
                                        </TableCell>
                                        {scope !== "student" && (
                                            <TableCell>
                                                <Link
                                                    href={`/dashboard/sessions/${s.id}`}
                                                    className={cn(
                                                        buttonVariants({ variant: "link", size: "sm" }),
                                                        "h-auto px-0"
                                                    )}
                                                >
                                                    Edit
                                                </Link>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                )}
            </div>
        </div>
    );
}
