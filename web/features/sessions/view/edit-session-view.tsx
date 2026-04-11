"use client";

import Link from "next/link";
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
import { getSessionById, updateSession } from "../model/sessions.repository";
import { Skeleton } from "@/components/ui/skeleton";

const schema = z
    .object({
        title: z.string().min(3, "Title must be at least 3 characters"),
        description: z.string().optional(),
        start_local: z.string().min(1, "Start required"),
        end_local: z.string().min(1, "End required"),
        status: z.enum(["scheduled", "in_progress", "completed", "cancelled", "postponed"]),
        meeting_link: z.string().optional(),
    })
    .refine(
        (data) => new Date(data.end_local).getTime() > new Date(data.start_local).getTime(),
        { message: "End must be after start", path: ["end_local"] }
    );

type FormValues = z.infer<typeof schema>;

function toLocalInput(scheduledDate: string, timeVal: string): string {
    const dateStr = scheduledDate.includes("T")
        ? scheduledDate.slice(0, 10)
        : scheduledDate.slice(0, 10);
    let hm = "09:00";
    if (timeVal.includes("T")) {
        hm = timeVal.slice(11, 16);
    } else if (/^\d{1,2}:\d{2}/.test(timeVal)) {
        hm = timeVal.slice(0, 5).padStart(5, "0");
    }
    return `${dateStr}T${hm}`;
}

export function EditSessionView({ id }: { id: string }) {
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [courseTitle, setCourseTitle] = useState("");

    const form = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            title: "",
            description: "",
            start_local: "",
            end_local: "",
            status: "scheduled",
            meeting_link: "",
        },
    });

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            setLoadError(false);
            const res = await getSessionById(id);
            if (cancelled) return;
            if (!res.ok || !res.data) {
                setLoadError(true);
                toast.error(res.message);
                setLoading(false);
                return;
            }
            const row = res.data as {
                title: string;
                description?: string | null;
                scheduled_date: string;
                start_time: string;
                end_time: string;
                status?: string | null;
                meeting_url?: string | null;
                courses?: { title?: string | null };
            };
            setCourseTitle(row.courses?.title ?? "");
            form.reset({
                title: row.title,
                description: row.description ?? "",
                start_local: toLocalInput(row.scheduled_date, row.start_time),
                end_local: toLocalInput(row.scheduled_date, row.end_time),
                status: (row.status ?? "scheduled") as FormValues["status"],
                meeting_link: row.meeting_url ?? "",
            });
            setLoading(false);
        })();
        return () => {
            cancelled = true;
        };
    }, [id, form]);

    async function onSubmit(values: FormValues) {
        const payload: Record<string, unknown> = {
            title: values.title,
            start_time: new Date(values.start_local).toISOString(),
            end_time: new Date(values.end_local).toISOString(),
            status: values.status,
        };
        if (values.description?.trim()) payload.description = values.description.trim();
        else payload.description = "";
        if (values.meeting_link?.trim()) payload.meeting_link = values.meeting_link.trim();
        else payload.meeting_link = "";

        const result = await updateSession(id, payload);
        if (result.ok) {
            toast.success("Session updated");
        } else {
            toast.error(result.message);
        }
    }

    if (loading) {
        return (
            <div className="mx-auto max-w-lg space-y-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-40 w-full" />
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="mx-auto max-w-lg space-y-6">
                <Link
                    href="/dashboard/sessions"
                    className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 inline-block")}
                >
                    ← Sessions
                </Link>
                <div className="rounded-xl border border-border bg-card p-6">
                    <h1 className="text-xl font-semibold tracking-tight">Session not available</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        This session could not be loaded. It may have been removed or you may not have access.
                    </p>
                    <Link
                        href="/dashboard/sessions"
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4 inline-flex")}
                    >
                        Back to sessions
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div>
                <Link
                    href="/dashboard/sessions"
                    className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 inline-block")}
                >
                    ← Sessions
                </Link>
                <h1 className="text-3xl font-bold tracking-tight">Edit session</h1>
                <p className="text-muted-foreground">
                    Update schedule, status, or meeting link
                    {courseTitle ? ` · ${courseTitle}` : ""}
                </p>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 rounded-xl border border-border bg-card p-6">
                <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" {...form.register("title")} />
                    {form.formState.errors.title && (
                        <p className="text-sm text-destructive">{form.formState.errors.title.message}</p>
                    )}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Input id="description" {...form.register("description")} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="start_local">Start</Label>
                        <Input id="start_local" type="datetime-local" {...form.register("start_local")} />
                        {form.formState.errors.start_local && (
                            <p className="text-sm text-destructive">{form.formState.errors.start_local.message}</p>
                        )}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="end_local">End</Label>
                        <Input id="end_local" type="datetime-local" {...form.register("end_local")} />
                        {form.formState.errors.end_local && (
                            <p className="text-sm text-destructive">{form.formState.errors.end_local.message}</p>
                        )}
                    </div>
                </div>
                <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                        value={form.watch("status")}
                        onValueChange={(v) => form.setValue("status", v as FormValues["status"])}
                    >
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
                    <Label htmlFor="meeting_link">Meeting link</Label>
                    <Input id="meeting_link" {...form.register("meeting_link")} placeholder="https://…" />
                </div>
                <button type="submit" className={cn(buttonVariants(), "w-full sm:w-auto")}>
                    Save changes
                </button>
            </form>
        </div>
    );
}
