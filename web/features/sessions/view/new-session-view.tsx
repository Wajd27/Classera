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
import {
    useNewSessionViewModel,
    type NewSessionFormValues,
} from "../view-model/use-new-session-view-model";

function formatCandidateLabel(c: { title: string; code: string | null }) {
    return c.code ? `${c.title} (${c.code})` : c.title;
}

export function NewSessionView() {
    const { sessionLoading, coursesLoading, courses, noCourses, form, onSubmit } = useNewSessionViewModel();
    const {
        register,
        watch,
        setValue,
        formState: { errors, isSubmitting },
    } = form;

    const courseId = watch("course_id");
    const status = watch("status");

    if (sessionLoading) {
        return <p className="text-muted-foreground">Loading…</p>;
    }

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div>
                <Link href="/dashboard/sessions" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2")}>
                    ← Sessions
                </Link>
                <h1 className="text-3xl font-bold tracking-tight">New session</h1>
                <p className="text-muted-foreground">Schedule a class meeting for one of your courses</p>
            </div>

            {coursesLoading ? (
                <p className="text-muted-foreground">Loading courses…</p>
            ) : noCourses ? (
                <p className="text-sm text-muted-foreground">
                    No courses available. Create a course first or ensure you are assigned as the teacher.
                </p>
            ) : (
                <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-card p-6">
                    <div className="space-y-2">
                        <Label htmlFor="course_id">Course</Label>
                        <select
                            id="course_id"
                            className={cn(
                                "h-9 w-full rounded-lg border border-input bg-background px-2.5 py-1 text-sm outline-none",
                                "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                            )}
                            value={courseId}
                            onChange={(e) => setValue("course_id", e.target.value, { shouldValidate: true })}
                        >
                            <option value="">Select a course</option>
                            {courses.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {formatCandidateLabel(c)}
                                </option>
                            ))}
                        </select>
                        {errors.course_id && (
                            <p className="text-sm text-destructive">{errors.course_id.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="title">Title</Label>
                        <Input id="title" {...register("title")} placeholder="Week 3 — Lab" />
                        {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description (optional)</Label>
                        <Input id="description" {...register("description")} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="start_local">Start</Label>
                            <Input id="start_local" type="datetime-local" {...register("start_local")} />
                            {errors.start_local && (
                                <p className="text-sm text-destructive">{errors.start_local.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="end_local">End</Label>
                            <Input id="end_local" type="datetime-local" {...register("end_local")} />
                            {errors.end_local && (
                                <p className="text-sm text-destructive">{errors.end_local.message}</p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Status</Label>
                        <Select value={status} onValueChange={(v) => setValue("status", v as NewSessionFormValues["status"])}>
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="scheduled">Scheduled</SelectItem>
                                <SelectItem value="in_progress">In progress</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                                <SelectItem value="postponed">Postponed</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="meeting_link">Meeting link (optional)</Label>
                        <Input id="meeting_link" type="url" placeholder="https://…" {...register("meeting_link")} />
                        {errors.meeting_link && (
                            <p className="text-sm text-destructive">{errors.meeting_link.message}</p>
                        )}
                    </div>

                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Saving…" : "Create session"}
                    </Button>
                </form>
            )}
        </div>
    );
}
