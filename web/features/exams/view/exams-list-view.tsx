"use client";

import Link from "next/link";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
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
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import { listExams, type ExamRow } from "../model/exams.repository";

export function ExamsListView() {
    const searchParams = useSearchParams();
    const courseFilter = searchParams.get("course_id") ?? undefined;
    const { data: session, status } = useSession();
    const [rows, setRows] = useState<ExamRow[]>([]);
    const [loading, setLoading] = useState(true);

    const canCreate =
        session?.user?.user_type === "institute_manager" ||
        session?.user?.user_type === "super_admin" ||
        session?.user?.user_type === "teacher";
    const isStudent = session?.user?.user_type === "student";

    useEffect(() => {
        if (status !== "authenticated") return;
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const data = await listExams(1, 100, courseFilter);
                if (!cancelled) setRows(data);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [status, courseFilter]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Exams</h1>
                    <p className="text-muted-foreground">
                        {isStudent
                            ? "Published exams for courses you are enrolled in"
                            : "Exams in your institute scope"}
                    </p>
                </div>
                {canCreate && (
                    <Link
                        href="/dashboard/exams/new"
                        className={cn(buttonVariants({ size: "sm" }), "inline-flex gap-1.5")}
                    >
                        <Plus className="size-4" />
                        New exam
                    </Link>
                )}
            </div>

            <div className="rounded-xl border border-border bg-card">
                {loading ? (
                    <div className="space-y-2 p-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                ) : rows.length === 0 ? (
                    <p className="p-8 text-center text-muted-foreground">
                        No exams yet.
                        {canCreate && (
                            <>
                                {" "}
                                <Link href="/dashboard/exams/new" className="text-primary underline">
                                    Create one
                                </Link>
                            </>
                        )}
                    </p>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Course</TableHead>
                                <TableHead>Title</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Duration</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.map((e) => (
                                <TableRow key={e.id}>
                                    <TableCell>
                                        <span className="font-medium">{e.courses?.title ?? "—"}</span>
                                        {e.courses?.code && (
                                            <span className="ml-1 text-muted-foreground">({e.courses.code})</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Link
                                            href={`/dashboard/exams/${e.id}`}
                                            className="font-medium text-primary underline-offset-4 hover:underline"
                                        >
                                            {e.title}
                                        </Link>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {e.exam_date
                                            ? format(new Date(e.exam_date), "PPp")
                                            : "—"}
                                    </TableCell>
                                    <TableCell>{e.duration_minutes ?? "—"} min</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="capitalize">
                                            {(e.status ?? "draft").replace("_", " ")}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </div>
        </div>
    );
}
