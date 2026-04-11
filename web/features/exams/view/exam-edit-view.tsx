"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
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
import { getExamById, updateExam, type ExamRow } from "../model/exams.repository";

const schema = z.object({
    title: z.string().min(3, "Title required"),
    description: z.string().optional(),
    date_local: z.string().min(1, "Exam date required"),
    duration_minutes: z.coerce.number().min(1),
    total_marks: z.coerce.number().min(1),
    passing_marks: z.coerce.number().min(1),
    status: z.enum(["draft", "published", "in_progress", "completed", "archived"]),
});

type FormValues = z.infer<typeof schema>;

function toLocalInput(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
        return "";
    }
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ExamEditView() {
    const params = useParams();
    const id = params.id as string;
    const router = useRouter();
    const { data: session, status: sessionStatus } = useSession();
    const [loadingExam, setLoadingExam] = useState(true);
    const [exam, setExam] = useState<ExamRow | null>(null);

    const form = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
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
        let cancelled = false;
        (async () => {
            setLoadingExam(true);
            try {
                const row = await getExamById(id);
                if (cancelled) return;
                setExam(row);
                if (row) {
                    form.reset({
                        title: row.title,
                        description: row.description ?? "",
                        date_local: row.exam_date ? toLocalInput(row.exam_date) : "",
                        duration_minutes: Number(row.duration_minutes ?? 60),
                        total_marks: Number(row.total_marks ?? 100),
                        passing_marks: Number(row.passing_marks ?? 50),
                        status: (row.status as FormValues["status"]) ?? "draft",
                    });
                }
            } finally {
                if (!cancelled) setLoadingExam(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [id, sessionStatus, form]);

    async function onSubmit(values: FormValues) {
        const payload: Record<string, unknown> = {
            title: values.title,
            date: new Date(values.date_local).toISOString(),
            duration_minutes: values.duration_minutes,
            total_marks: values.total_marks,
            passing_marks: values.passing_marks,
            status: values.status,
        };
        payload.description = (values.description ?? "").trim();

        const res = await updateExam(id, payload);
        if (res.ok) {
            toast.success("Exam updated");
            router.push(`/dashboard/exams/${id}`);
            router.refresh();
        } else {
            toast.error(res.message);
        }
    }

    const ut = session?.user?.user_type ?? "";
    const allowed =
        ut === "institute_manager" || ut === "super_admin" || ut === "teacher";

    if (sessionStatus === "loading" || loadingExam) {
        return <p className="text-muted-foreground">Loading…</p>;
    }
    if (!allowed) {
        return <p className="text-muted-foreground">You do not have permission to edit exams.</p>;
    }
    if (!exam) {
        return (
            <div className="space-y-4">
                <p className="text-muted-foreground">Exam not found.</p>
                <Link href="/dashboard/exams" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                    ← Back to exams
                </Link>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold tracking-tight">Edit exam</h1>
                <Link
                    href={`/dashboard/exams/${id}`}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                    Cancel
                </Link>
            </div>

            <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
                Course:{" "}
                <span className="font-medium text-foreground">
                    {exam.courses?.title ?? "—"}
                    {exam.courses?.code ? ` (${exam.courses.code})` : ""}
                </span>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 rounded-xl border border-border bg-card p-6">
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
                        onValueChange={(v) => form.setValue("status", v as FormValues["status"])}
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
                    Save changes
                </button>
            </form>
        </div>
    );
}
