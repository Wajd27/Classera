"use client";

import Link from "next/link";
import { format } from "date-fns";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { useCourseDetailViewModel } from "../view-model/use-course-detail-view-model";

export function CourseDetailView() {
    const { course, sessions, loading } = useCourseDetailViewModel();

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-48 w-full" />
            </div>
        );
    }

    if (!course) {
        return <p className="text-muted-foreground">Course not found</p>;
    }

    return (
        <div className="space-y-6">
            <div>
                <Link href="/dashboard/courses" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2")}>
                    ← Courses
                </Link>
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">{course.title}</h1>
                        <p className="text-muted-foreground">
                            {course.code && `${course.code} · `}
                            {course.institutes?.name}
                        </p>
                    </div>
                    <Badge variant="outline" className="capitalize">
                        {(course.status ?? "draft").replace("_", " ")}
                    </Badge>
                </div>
            </div>

            <Tabs defaultValue="overview">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="students">Students</TabsTrigger>
                    <TabsTrigger value="sessions">Sessions</TabsTrigger>
                    <TabsTrigger value="materials">Materials</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="mt-4 space-y-4 rounded-xl border border-border bg-card p-6">
                    {course.description && <p className="text-sm">{course.description}</p>}
                    <dl className="grid gap-2 text-sm sm:grid-cols-2">
                        <div>
                            <dt className="text-muted-foreground">Teacher</dt>
                            <dd className="font-medium">{course.teachers?.users?.full_name ?? "—"}</dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">Enrolled</dt>
                            <dd className="font-medium">
                                {course.current_enrollment ?? course.course_enrollments?.length ?? 0}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">Start</dt>
                            <dd className="font-medium">
                                {course.start_date ? format(new Date(course.start_date), "PP") : "—"}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">End</dt>
                            <dd className="font-medium">
                                {course.end_date ? format(new Date(course.end_date), "PP") : "—"}
                            </dd>
                        </div>
                    </dl>
                </TabsContent>
                <TabsContent value="students" className="mt-4 rounded-xl border border-border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {(course.course_enrollments ?? []).length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                                        No enrollments
                                    </TableCell>
                                </TableRow>
                            ) : (
                                course.course_enrollments.map((e) => (
                                    <TableRow key={e.id}>
                                        <TableCell className="font-medium">
                                            {e.students?.users_students_user_idTousers?.full_name ?? "—"}
                                        </TableCell>
                                        <TableCell>
                                            {e.students?.users_students_user_idTousers?.email ?? "—"}
                                        </TableCell>
                                        <TableCell className="capitalize">
                                            {(e.enrollment_status ?? "enrolled").replace("_", " ")}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TabsContent>
                <TabsContent value="sessions" className="mt-4 rounded-xl border border-border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Title</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sessions.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                                        No sessions scheduled
                                    </TableCell>
                                </TableRow>
                            ) : (
                                sessions.map((s) => (
                                    <TableRow key={s.id}>
                                        <TableCell className="font-medium">{s.title}</TableCell>
                                        <TableCell>{format(new Date(s.scheduled_date), "PP")}</TableCell>
                                        <TableCell className="capitalize">{s.session_type}</TableCell>
                                        <TableCell className="capitalize">
                                            {(s.status ?? "scheduled").replace("_", " ")}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TabsContent>
                <TabsContent
                    value="materials"
                    className="mt-4 rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm text-muted-foreground"
                >
                    Course materials and uploads will be managed here in a future release.
                </TabsContent>
            </Tabs>
        </div>
    );
}
