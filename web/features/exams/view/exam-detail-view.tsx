"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Pencil, Trash2 } from "lucide-react";
import {
    deleteExam,
    getExamById,
    listExamAttempts,
    type ExamQuestionRow,
    type ExamRow,
    type StaffExamAttemptRow,
} from "../model/exams.repository";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

function parseOptions(raw: unknown): { id: string; label: string }[] {
    if (raw == null) return [];
    if (Array.isArray(raw)) {
        return raw.map((o, i) => {
            if (typeof o === "string") {
                return { id: String(i), label: o };
            }
            if (o && typeof o === "object") {
                const r = o as Record<string, unknown>;
                const id = r.id != null ? String(r.id) : String(i);
                const label =
                    (typeof r.text === "string" && r.text) ||
                    (typeof r.label === "string" && r.label) ||
                    String(id);
                return { id, label };
            }
            return { id: String(i), label: String(o) };
        });
    }
    return [];
}

function formatQuestionType(t: string): string {
    return t.replace(/_/g, " ");
}

function ExamQuestionPreview({
    q,
    index,
    showAnswerHints,
}: {
    q: ExamQuestionRow;
    index: number;
    showAnswerHints: boolean;
}) {
    const opts = parseOptions(q.options);
    const isChoice = q.question_type === "multiple_choice" || q.question_type === "true_false";

    return (
        <li className="rounded-lg border border-border bg-muted/20 p-4">
            <div className="flex flex-wrap items-baseline gap-2 text-sm">
                <span className="font-semibold text-foreground">Question {index}</span>
                <span className="text-muted-foreground">·</span>
                <span className="capitalize text-muted-foreground">{formatQuestionType(q.question_type)}</span>
                {q.points != null ? (
                    <>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-muted-foreground">{String(q.points)} pts</span>
                    </>
                ) : null}
                {q.is_active === false ? (
                    <Badge variant="secondary" className="text-xs">
                        Inactive
                    </Badge>
                ) : null}
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{q.question_text}</p>
            {isChoice && opts.length > 0 ? (
                <ul className="mt-3 list-inside list-[circle] space-y-1 text-sm text-muted-foreground">
                    {opts.map((o) => (
                        <li key={o.id}>{o.label}</li>
                    ))}
                </ul>
            ) : !isChoice ? (
                <p className="mt-3 text-sm italic text-muted-foreground">Free response (text answer)</p>
            ) : null}
            {showAnswerHints && q.correct_answer?.trim() ? (
                <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                    Correct option id: <span className="font-mono text-foreground">{q.correct_answer}</span>
                </p>
            ) : null}
            {q.explanation?.trim() ? (
                <p className="mt-2 text-xs text-muted-foreground">
                    <span className="font-medium">Note:</span> {q.explanation}
                </p>
            ) : null}
        </li>
    );
}

export function ExamDetailView() {
    const params = useParams();
    const id = params.id as string;
    const router = useRouter();
    const { data: session, status } = useSession();
    const [exam, setExam] = useState<ExamRow | null | undefined>(undefined);
    const [deleting, setDeleting] = useState(false);
    const [attemptSummaries, setAttemptSummaries] = useState<
        { id: string; status?: string | null }[]
    >([]);
    const [staffAttempts, setStaffAttempts] = useState<StaffExamAttemptRow[]>([]);

    const ut = session?.user?.user_type ?? "";
    const canMutate =
        ut === "institute_manager" || ut === "super_admin" || ut === "teacher";
    const isStudent = ut === "student";

    useEffect(() => {
        if (status !== "authenticated") return;
        let cancelled = false;
        (async () => {
            const row = await getExamById(id);
            if (!cancelled) setExam(row);
            if (!cancelled && ut === "student" && row) {
                const attempts = (await listExamAttempts(id)) as { id: string; status?: string }[];
                setAttemptSummaries(attempts);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [id, status, ut]);

    useEffect(() => {
        if (status !== "authenticated" || !canMutate) return;
        let cancelled = false;
        (async () => {
            const rows = (await listExamAttempts(id)) as StaffExamAttemptRow[];
            if (!cancelled) setStaffAttempts(rows);
        })();
        return () => {
            cancelled = true;
        };
    }, [id, status, canMutate]);

    async function handleDelete() {
        if (!exam || !confirm(`Delete exam “${exam.title}”? This cannot be undone.`)) {
            return;
        }
        setDeleting(true);
        try {
            const res = await deleteExam(id);
            if (res.ok) {
                toast.success("Exam deleted");
                router.push("/dashboard/exams");
                router.refresh();
            } else {
                toast.error(res.message);
            }
        } finally {
            setDeleting(false);
        }
    }

    if (status === "loading" || exam === undefined) {
        return <p className="text-muted-foreground">Loading…</p>;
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

    const attempts = exam.exam_attempts?.length ?? 0;
    const questions = exam.exam_questions ?? [];
    const inProgress = attemptSummaries.find((a) => a.status === "in_progress");
    const canTake = isStudent && exam.status === "published" && !inProgress;
    const showAnswerHints = canMutate;

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href="/dashboard/exams"
                    className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2")}
                >
                    ← Exams
                </Link>
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">{exam.title}</h1>
                        <p className="text-muted-foreground">
                            {exam.courses?.title ?? "Course"}
                            {exam.courses?.code ? ` · ${exam.courses.code}` : ""}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                            {(exam.status ?? "draft").replace("_", " ")}
                        </Badge>
                        {canMutate && (
                            <>
                                <Link
                                    href={`/dashboard/exams/${id}/edit`}
                                    className={cn(buttonVariants({ size: "sm" }), "inline-flex gap-1.5")}
                                >
                                    <Pencil className="size-4" />
                                    Edit
                                </Link>
                                <button
                                    type="button"
                                    disabled={deleting}
                                    className={cn(
                                        buttonVariants({ size: "sm", variant: "destructive" }),
                                        "inline-flex gap-1.5"
                                    )}
                                    onClick={() => void handleDelete()}
                                >
                                    <Trash2 className="size-4" />
                                    {deleting ? "Deleting…" : "Delete"}
                                </button>
                            </>
                        )}
                        {isStudent && (
                            <>
                                {inProgress ? (
                                    <Link
                                        href={`/dashboard/exams/${id}/take`}
                                        className={cn(buttonVariants({ size: "sm" }), "inline-flex gap-1.5")}
                                    >
                                        Continue exam
                                    </Link>
                                ) : canTake ? (
                                    <Link
                                        href={`/dashboard/exams/${id}/take`}
                                        className={cn(buttonVariants({ size: "sm" }), "inline-flex gap-1.5")}
                                    >
                                        Take exam
                                    </Link>
                                ) : null}
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 text-sm">
                <dl className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <dt className="text-muted-foreground">Scheduled</dt>
                        <dd className="font-medium">
                            {exam.exam_date ? format(new Date(exam.exam_date), "PPp") : "—"}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">Duration</dt>
                        <dd className="font-medium">{exam.duration_minutes ?? "—"} minutes</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">Total marks</dt>
                        <dd className="font-medium">{String(exam.total_marks ?? "—")}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">Passing marks</dt>
                        <dd className="font-medium">{String(exam.passing_marks ?? "—")}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">Attempts recorded</dt>
                        <dd className="font-medium">{attempts}</dd>
                    </div>
                </dl>
                {exam.description?.trim() ? (
                    <div className="mt-4 border-t border-border pt-4">
                        <p className="text-muted-foreground">Description</p>
                        <p className="mt-1 whitespace-pre-wrap">{exam.description}</p>
                    </div>
                ) : null}
            </div>

            {canMutate ? (
                <div className="rounded-xl border border-border bg-card p-6">
                    <h2 className="text-lg font-semibold tracking-tight">Student attempts</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Recent submissions and in-progress attempts for this exam.
                    </p>
                    {staffAttempts.length === 0 ? (
                        <p className="mt-4 text-sm text-muted-foreground">No attempts yet.</p>
                    ) : (
                        <Table className="mt-4">
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead className="w-[1%] whitespace-nowrap">Attempt</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Score</TableHead>
                                    <TableHead>Submitted</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {staffAttempts.map((a) => {
                                    const u = a.students?.users_students_user_idTousers;
                                    const name = u?.full_name?.trim() || u?.email || "—";
                                    const sub = a.submitted_at
                                        ? format(new Date(a.submitted_at), "PPp")
                                        : "—";
                                    const score =
                                        a.score != null && a.score !== ""
                                            ? String(a.score)
                                            : "—";
                                    return (
                                        <TableRow key={a.id}>
                                            <TableCell>
                                                <span className="font-medium">{name}</span>
                                                {u?.full_name && u?.email ? (
                                                    <div className="text-xs text-muted-foreground">
                                                        {u.email}
                                                    </div>
                                                ) : null}
                                            </TableCell>
                                            <TableCell className="tabular-nums">
                                                {a.attempt_number ?? "—"}
                                            </TableCell>
                                            <TableCell className="capitalize">
                                                {(a.status ?? "—").replace(/_/g, " ")}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {score}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">{sub}</TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </div>
            ) : null}

            <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-lg font-semibold tracking-tight">Questions</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    {questions.length === 0
                        ? isStudent
                            ? "This exam does not include any questions yet."
                            : "No questions yet. Students need at least one question before they can complete a meaningful attempt."
                        : `${questions.length} question${questions.length === 1 ? "" : "s"}`}
                </p>
                {questions.length > 0 ? (
                    <ol className="mt-4 list-none space-y-3">
                        {questions.map((q, i) => (
                            <ExamQuestionPreview
                                key={q.id}
                                q={q}
                                index={i + 1}
                                showAnswerHints={showAnswerHints}
                            />
                        ))}
                    </ol>
                ) : null}
            </div>
        </div>
    );
}
