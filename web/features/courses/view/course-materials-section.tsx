"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    deleteCourseMaterial,
    listCourseMaterials,
    uploadCourseMaterial,
} from "../model/courses.repository";
import type { CourseMaterialRow } from "../model/courses.types";
import { Trash2, Upload } from "lucide-react";

type Props = {
    courseId: string;
    canManage: boolean;
};

export function CourseMaterialsSection({ courseId, canManage }: Props) {
    const [rows, setRows] = useState<CourseMaterialRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [title, setTitle] = useState("");
    const [removingId, setRemovingId] = useState<string | null>(null);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const data = await listCourseMaterials(courseId);
            setRows(data);
        } finally {
            setLoading(false);
        }
    }, [courseId]);

    useEffect(() => {
        void reload();
    }, [reload]);

    async function handleUpload(fileList: FileList | null) {
        const file = fileList?.[0];
        if (!file) return;
        const t = title.trim();
        if (t.length < 1) {
            toast.error("Enter a title for this material");
            return;
        }
        setUploading(true);
        try {
            const form = new FormData();
            form.set("title", t);
            form.set("file", file);
            const res = await uploadCourseMaterial(courseId, form);
            if (res.ok) {
                toast.success("Uploaded");
                setTitle("");
                await reload();
            } else {
                toast.error(res.message);
            }
        } finally {
            setUploading(false);
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Remove this material?")) return;
        setRemovingId(id);
        try {
            const res = await deleteCourseMaterial(courseId, id);
            if (res.ok) {
                toast.success("Removed");
                await reload();
            } else {
                toast.error(res.message);
            }
        } finally {
            setRemovingId(null);
        }
    }

    if (loading) {
        return <p className="text-sm text-muted-foreground">Loading materials…</p>;
    }

    return (
        <div className="space-y-6">
            {canManage && (
                <div className="rounded-xl border border-border bg-card p-4">
                    <h3 className="text-sm font-semibold">Upload</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Requires{" "}
                        <code className="rounded bg-muted px-1 py-0.5 text-[0.7rem]">BLOB_READ_WRITE_TOKEN</code>{" "}
                        on the server (see env examples).
                    </p>
                    <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                        <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                            <span className="text-muted-foreground">Title</span>
                            <input
                                className={cn(
                                    "h-9 rounded-lg border border-input bg-background px-2.5 py-1 text-sm outline-none",
                                    "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                                )}
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Week 3 slides"
                                maxLength={255}
                            />
                        </label>
                        <label
                            className={cn(
                                buttonVariants({ variant: "secondary", size: "sm" }),
                                "cursor-pointer gap-1.5"
                            )}
                        >
                            <Upload className="size-4" />
                            {uploading ? "Uploading…" : "Choose file"}
                            <input
                                type="file"
                                className="sr-only"
                                disabled={uploading || title.trim().length < 1}
                                onChange={(e) => void handleUpload(e.target.files)}
                            />
                        </label>
                    </div>
                </div>
            )}

            <div className="rounded-xl border border-border bg-card">
                {rows.length === 0 ? (
                    <p className="p-8 text-center text-sm text-muted-foreground">
                        No materials yet{canManage ? " — upload a file above." : "."}
                    </p>
                ) : (
                    <ul className="divide-y divide-border">
                        {rows.map((m) => (
                            <li
                                key={m.id}
                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                            >
                                <div className="min-w-0">
                                    <p className="font-medium">{m.title}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {m.material_type}
                                        {m.file_name ? ` · ${m.file_name}` : ""}
                                        {m.users?.full_name ? ` · ${m.users.full_name}` : ""}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <a
                                        href={m.file_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                                    >
                                        Open
                                    </a>
                                    {canManage && (
                                        <button
                                            type="button"
                                            className={cn(
                                                buttonVariants({ variant: "destructive", size: "sm" }),
                                                "gap-1"
                                            )}
                                            disabled={removingId === m.id}
                                            onClick={() => void handleDelete(m.id)}
                                        >
                                            <Trash2 className="size-4" />
                                            {removingId === m.id ? "…" : ""}
                                        </button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
