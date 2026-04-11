"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
import { cn } from "@/lib/utils";
import { listCourses } from "@/features/courses/model/courses.repository";
import type { CourseRow } from "@/features/courses/model/courses.types";

export function TeacherRosterView() {
    const { data: session, status } = useSession();
    const [rows, setRows] = useState<CourseRow[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status !== "authenticated") return;
        if (session?.user?.user_type !== "teacher") {
            setLoading(false);
            return;
        }
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const data = await listCourses(1, 200, "teacher", { enrollmentCounts: true });
                if (!cancelled) setRows(data);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [status, session?.user?.user_type]);

    if (status === "loading" || loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-48 w-full" />
            </div>
        );
    }

    if (session?.user?.user_type !== "teacher") {
        return (
            <p className="text-muted-foreground">
                Class rosters are available to teachers. Open a course from{" "}
                <Link href="/dashboard/courses" className="text-primary underline">
                    My courses
                </Link>{" "}
                instead.
            </p>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Class rosters</h1>
                <p className="text-muted-foreground">
                    Active enrollments per class you teach. Open a course to add or remove students (same as the
                    Students tab). Grading workflows can build on exams and enrollments later.
                </p>
            </div>

            <div className="rounded-xl border border-border bg-card">
                {rows.length === 0 ? (
                    <p className="p-8 text-center text-muted-foreground">
                        No courses assigned yet. When a manager assigns you to a course, it will appear here.
                    </p>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Course</TableHead>
                                <TableHead className="w-32 text-right">Enrolled</TableHead>
                                <TableHead className="w-48 text-right">Roster</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.map((c) => (
                                <TableRow key={c.id}>
                                    <TableCell>
                                        <span className="font-medium">{c.title}</span>
                                        {c.code && (
                                            <span className="ml-1 text-muted-foreground">({c.code})</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {c.enrollment_count ?? "—"}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Link
                                            href={`/dashboard/courses/${c.id}?tab=students`}
                                            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                                        >
                                            Manage roster
                                        </Link>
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
