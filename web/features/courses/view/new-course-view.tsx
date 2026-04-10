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
import { useNewCourseViewModel, type NewCourseFormValues } from "../view-model/use-new-course-view-model";

export function NewCourseView() {
    const {
        sessionLoading,
        loading,
        teachers,
        courseStatus,
        setCourseStatus,
        form,
        setValue,
        onSubmit,
    } = useNewCourseViewModel();
    const {
        register,
        formState: { errors },
    } = form;

    if (sessionLoading) {
        return <p className="text-muted-foreground">Loading…</p>;
    }

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div>
                <Link href="/dashboard/courses" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2")}>
                    ← Courses
                </Link>
                <h1 className="text-3xl font-bold tracking-tight">New course</h1>
            </div>
            <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-card p-6">
                <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" {...register("title")} />
                    {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="code">Code</Label>
                    <Input id="code" placeholder="CS101" {...register("code")} />
                    {errors.code && <p className="text-sm text-destructive">{errors.code.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Input id="description" {...register("description")} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="start_date">Start date</Label>
                        <Input id="start_date" type="date" {...register("start_date")} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="end_date">End date</Label>
                        <Input id="end_date" type="date" {...register("end_date")} />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                        value={courseStatus}
                        onValueChange={(v) => {
                            const s = v as NewCourseFormValues["status"];
                            setCourseStatus(s);
                            setValue("status", s);
                        }}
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
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Teacher (optional)</Label>
                    <Select
                        onValueChange={(v: unknown) =>
                            setValue("teacher_id", v === "_none" ? "" : String(v))
                        }
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Assign later" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="_none">None</SelectItem>
                            {teachers.map((t) => (
                                <SelectItem key={t.id} value={t.id}>
                                    {t.full_name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <Button type="submit" disabled={loading}>
                    {loading ? "Saving…" : "Create course"}
                </Button>
            </form>
        </div>
    );
}
