"use client";

import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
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
    const { loading, statusFilter, setStatusFilter, filtered } = useSessionsListViewModel();

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Sessions</h1>
                    <p className="text-muted-foreground">Scheduled class meetings</p>
                </div>
                <div className="w-full max-w-xs space-y-2">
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
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                                        No sessions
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
