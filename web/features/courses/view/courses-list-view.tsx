"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import { useCoursesListViewModel } from "../view-model/use-courses-list-view-model";

export function CoursesListView() {
    const { rows, loading, scope } = useCoursesListViewModel();
    const showNewCourse = scope === "manager";

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        {scope === "manager" ? "Courses" : "My courses"}
                    </h1>
                    <p className="text-muted-foreground">
                        {scope === "manager" && "Programs and classes in your institutes"}
                        {scope === "teacher" && "Courses you are assigned to teach"}
                        {scope === "student" && "Courses you are enrolled in"}
                    </p>
                </div>
                {showNewCourse && (
                    <Link
                        href="/dashboard/courses/new"
                        className={cn(buttonVariants(), "inline-flex w-fit gap-1")}
                    >
                        <Plus className="size-4" />
                        New course
                    </Link>
                )}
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
                                <TableHead>Title</TableHead>
                                <TableHead>Code</TableHead>
                                <TableHead>Teacher</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                                        No courses yet
                                    </TableCell>
                                </TableRow>
                            ) : (
                                rows.map((c) => (
                                    <TableRow key={c.id}>
                                        <TableCell className="font-medium">{c.title}</TableCell>
                                        <TableCell>{c.code ?? "—"}</TableCell>
                                        <TableCell>{c.teachers?.users?.full_name ?? "—"}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="capitalize">
                                                {(c.status ?? "draft").replace("_", " ")}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Link
                                                href={`/dashboard/courses/${c.id}`}
                                                className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                                            >
                                                Open
                                            </Link>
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
