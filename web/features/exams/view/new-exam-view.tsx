"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { listCourses, type CoursesListScope } from "@/features/courses/model/courses.repository";
import type { CourseRow } from "@/features/courses/model/courses.types";
import { createExam } from "../model/exams.repository";

/** Placeholder value so Base UI Select stays controlled and always matches a SelectItem (not a raw ""). */
const COURSE_SELECT_NONE = "__course_none__";

const schema = z.object({
    course_id: z.string().uuid("Pick a course"),
    title: z.string().min(3, "Title required"),
    description: z.string().optional(),
    date_local: z.string().min(1, "Exam date required"),
    duration_minutes: z.coerce.number().min(1),
    total_marks: z.coerce.number().min(1),
    passing_marks: z.coerce.number().min(1),
    status: z.enum(["draft", "published", "in_progress", "completed", "archived"]),
});

type FormValues = z.infer<typeof schema>;

function scopeFromUserType(userType?: string | null): CoursesListScope {
    const t = userType ?? "";
    if (t === "institute_manager" || t === "super_admin") return "manager";
    return "teacher";
}

/** Base UI Select shows the raw value when items are not mounted yet; keep the trigger human-readable. */
function courseSelectTriggerLabel(
    courseId: string | undefined,
    courses: CourseRow[],
    coursesLoading: boolean
): string | undefined {
    if (courseId == null || courseId === "") return undefined;
    const c = courses.find((r) => r.id === courseId);
    if (c) {
        const title = (c.title ?? "").trim() || "Course";
        return c.code ? `${title} (${c.code})` : title;
    }
    if (coursesLoading) return "Loading…";
    return "Course unavailable";
}

export function NewExamView() {
    const searchParams = useSearchParams();
    const presetCourseId = searchParams.get("course_id");
    const { data: session, status: sessionStatus } = useSession();
    const router = useRouter();
    const [courses, setCourses] = useState<CourseRow[]>([]);
    const [coursesLoading, setCoursesLoading] = useState(true);

    const form = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            course_id: "",
            title: "",
            description: "",
            date_local: "",
            duration_minutes: 60,
            total_marks: 100,
            passing_marks: 50,
            status: "draft",
        },
    });

    useEffect(() => {
        if (sessionStatus !== "authenticated") return;
        const scope = scopeFromUserType(session?.user?.user_type);
        let cancelled = false;
        (async () => {
            setCoursesLoading(true);
            try {
                const rows = await listCourses(1, 200, scope);
                if (!cancelled) {
                    setCourses(rows);
                    const pick =
                        (presetCourseId && rows.some((r) => r.id === presetCourseId)
                            ? presetCourseId
                            : null) ?? (rows.length === 1 ? rows[0]!.id : "");
                    if (pick) form.setValue("course_id", pick);
                }
            } finally {
                if (!cancelled) setCoursesLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [sessionStatus, session?.user?.user_type, form, presetCourseId]);

    async function onSubmit(values: FormValues) {
        const payload: Record<string, unknown> = {
            course_id: values.course_id,
            title: values.title,
            date: new Date(values.date_local).toISOString(),
            duration_minutes: values.duration_minutes,
            total_marks: values.total_marks,
            passing_marks: values.passing_marks,
            status: values.status,
        };
        if (values.description?.trim()) payload.description = values.description.trim();

        const res = await createExam(payload);
        if (res.ok) {
            toast.success("Exam created");
            router.push("/dashboard/exams");
            router.refresh();
        } else {
            toast.error(res.message);
        }
    }

    const ut = session?.user?.user_type ?? "";
    const allowed =
        ut === "institute_manager" || ut === "super_admin" || ut === "teacher";

    if (sessionStatus === "loading") {
        return <p className="text-muted-foreground">Loading…</p>;
    }
    if (!allowed) {
        return (
            <p className="text-muted-foreground">
                You do not have permission to create exams.
            </p>
        );
    }

    const courseId = form.watch("course_id") ?? "";
    const courseSelectValue = courseId === "" ? COURSE_SELECT_NONE : courseId;
    const courseTriggerText = courseSelectTriggerLabel(courseId, courses, coursesLoading);

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold tracking-tight">New exam</h1>
                <Link href="/dashboard/exams" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                    Cancel
                </Link>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 rounded-xl border border-border bg-card p-6">
                <div className="space-y-2">
                    <Label>Course</Label>
                    <Select
                        value={courseSelectValue}
                        onValueChange={(v) =>
                            form.setValue(
                                "course_id",
                                v === COURSE_SELECT_NONE ? "" : String(v),
                                { shouldValidate: true }
                            )
                        }
                        disabled={coursesLoading || courses.length === 0}
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder={coursesLoading ? "Loading…" : "Select course"}>
                                {courseTriggerText}
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={COURSE_SELECT_NONE}>
                                <span className="text-muted-foreground">Select course</span>
                            </SelectItem>
                            {courses.map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                    {c.title}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {form.formState.errors.course_id && (
                        <p className="text-sm text-destructive">{form.formState.errors.course_id.message}</p>
                    )}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" {...form.register("title")} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Input id="description" {...form.register("description")} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="date_local">Exam date & time</Label>
                    <Input id="date_local" type="datetime-local" {...form.register("date_local")} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2">
                        <Label>Duration (min)</Label>
                        <Input type="number" {...form.register("duration_minutes")} />
                    </div>
                    <div className="space-y-2">
                        <Label>Total marks</Label>
                        <Input type="number" {...form.register("total_marks")} />
                    </div>
                    <div className="space-y-2">
                        <Label>Pass marks</Label>
                        <Input type="number" {...form.register("passing_marks")} />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                        value={form.watch("status")}
                        onValueChange={(v) =>
                            form.setValue("status", v as FormValues["status"])
                        }
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="published">Published</SelectItem>
                            <SelectItem value="in_progress">In progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <button type="submit" className={cn(buttonVariants(), "w-full sm:w-auto")}>
                    Create exam
                </button>
            </form>
        </div>
    );
}
