"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    getExamAttempt,
    listExamAttempts,
    patchExamAttempt,
    startExamAttempt,
} from "../model/exams.repository";

type QuestionRow = {
    id: string;
    question_text: string;
    question_type: string;
    options?: unknown;
    points?: unknown;
};

type AnswerState = Record<string, { selected_option_id?: string; answer_text?: string }>;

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

export function ExamTakeView() {
    const params = useParams();
    const router = useRouter();
    const examId = params.id as string;
    const { status } = useSession();

    const [loading, setLoading] = useState(true);
    const [attemptId, setAttemptId] = useState<string | null>(null);
    const [questions, setQuestions] = useState<QuestionRow[]>([]);
    const [examTitle, setExamTitle] = useState("");
    const [attemptStatus, setAttemptStatus] = useState<string | null>(null);
    const [scores, setScores] = useState<{ total_score?: unknown; percentage?: unknown; passed?: boolean | null }>(
        {}
    );
    const [answers, setAnswers] = useState<AnswerState>({});
    const [saving, setSaving] = useState(false);

    const loadAttemptBundle = useCallback(
        async (id: string) => {
            const res = await getExamAttempt(examId, id);
            if (!res.ok || !res.data) {
                toast.error("message" in res ? res.message : "Could not load attempt");
                return;
            }
            const d = res.data as {
                questions?: QuestionRow[];
                attempt?: { status?: string | null; total_score?: unknown; percentage?: unknown; passed?: boolean | null };
                answers?: { question_id: string; selected_option_id?: string | null; answer_text?: string | null }[];
                exam?: { title?: string };
            };
            setQuestions(d.questions ?? []);
            setExamTitle(d.exam?.title ?? "");
            const st = d.attempt?.status ?? null;
            setAttemptStatus(st);
            setScores({
                total_score: d.attempt?.total_score,
                percentage: d.attempt?.percentage,
                passed: d.attempt?.passed,
            });
            const next: AnswerState = {};
            for (const a of d.answers ?? []) {
                next[a.question_id] = {
                    selected_option_id: a.selected_option_id ?? undefined,
                    answer_text: a.answer_text ?? undefined,
                };
            }
            setAnswers(next);
        },
        [examId]
    );

    useEffect(() => {
        if (status !== "authenticated") return;
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const rows = (await listExamAttempts(examId)) as {
                    id?: string;
                    status?: string;
                }[];
                const open = rows.find((r) => r.status === "in_progress");
                if (open?.id) {
                    if (!cancelled) {
                        setAttemptId(open.id);
                        await loadAttemptBundle(open.id);
                    }
                    return;
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [status, examId, loadAttemptBundle]);

    async function handleStart() {
        setLoading(true);
        try {
            const res = await startExamAttempt(examId);
            if (!res.ok) {
                toast.error(res.message);
                return;
            }
            const att = res.attempt as { id?: string } | undefined;
            if (att?.id) {
                setAttemptId(att.id);
                await loadAttemptBundle(att.id);
            }
        } finally {
            setLoading(false);
        }
    }

    async function handleSave() {
        if (!attemptId || attemptStatus !== "in_progress") return;
        setSaving(true);
        try {
            const payload = Object.entries(answers).map(([question_id, v]) => ({
                question_id,
                selected_option_id: v.selected_option_id,
                answer_text: v.answer_text,
            }));
            const res = await patchExamAttempt(examId, attemptId, {
                action: "save",
                answers: payload,
            });
            if (!res.ok) {
                toast.error(res.message);
                return;
            }
            toast.success("Saved");
        } finally {
            setSaving(false);
        }
    }

    async function handleSubmit() {
        if (!attemptId || attemptStatus !== "in_progress") return;
        if (!confirm("Submit this exam? You cannot edit answers after submitting.")) {
            return;
        }
        setSaving(true);
        try {
            const payload = Object.entries(answers).map(([question_id, v]) => ({
                question_id,
                selected_option_id: v.selected_option_id,
                answer_text: v.answer_text,
            }));
            const res = await patchExamAttempt(examId, attemptId, {
                action: "submit",
                answers: payload,
            });
            if (!res.ok) {
                toast.error(res.message);
                return;
            }
            toast.success("Submitted");
            setAttemptStatus("submitted");
            await loadAttemptBundle(attemptId);
            router.refresh();
        } finally {
            setSaving(false);
        }
    }

    function setChoice(qid: string, selected_option_id: string) {
        setAnswers((prev) => ({
            ...prev,
            [qid]: { ...prev[qid], selected_option_id },
        }));
    }

    function setText(qid: string, answer_text: string) {
        setAnswers((prev) => ({
            ...prev,
            [qid]: { ...prev[qid], answer_text },
        }));
    }

    if (status === "loading" || loading) {
        return <p className="text-muted-foreground">Loading…</p>;
    }

    const done = attemptStatus && attemptStatus !== "in_progress";

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href={`/dashboard/exams/${examId}`}
                    className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2")}
                >
                    ← Exam
                </Link>
                <h1 className="text-2xl font-bold tracking-tight">{examTitle || "Exam"}</h1>
                <p className="text-muted-foreground">
                    {done ? "This attempt is finished." : "Answer all questions, save as you go, then submit."}
                </p>
            </div>

            {!attemptId && (
                <div className="rounded-xl border border-border bg-card p-6">
                    <p className="mb-4 text-sm text-muted-foreground">
                        Start a new attempt when you are ready. The timer uses the exam duration from your instructor
                        (enforced in a later release).
                    </p>
                    <button
                        type="button"
                        className={cn(buttonVariants())}
                        onClick={() => void handleStart()}
                    >
                        Start exam
                    </button>
                </div>
            )}

            {attemptId && done && (
                <div className="rounded-xl border border-border bg-card p-6 text-sm">
                    <p className="font-medium">Results</p>
                    <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                        <div>
                            <dt className="text-muted-foreground">Score</dt>
                            <dd>{scores.total_score != null ? String(scores.total_score) : "—"}</dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">Percentage</dt>
                            <dd>{scores.percentage != null ? String(scores.percentage) : "—"}</dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">Pass</dt>
                            <dd>
                                {scores.passed === true ? "Yes" : scores.passed === false ? "No" : "Pending / n/a"}
                            </dd>
                        </div>
                    </dl>
                </div>
            )}

            {attemptId && !done && questions.length === 0 && (
                <p className="text-muted-foreground">No questions on this exam yet.</p>
            )}

            {attemptId &&
                !done &&
                questions.map((q, idx) => {
                    const opts = parseOptions(q.options);
                    const st = answers[q.id] ?? {};
                    return (
                        <div key={q.id} className="rounded-xl border border-border bg-card p-6">
                            <p className="text-sm font-medium text-muted-foreground">
                                Question {idx + 1}
                                {q.points != null ? ` · ${String(q.points)} pts` : ""}
                            </p>
                            <p className="mt-2 whitespace-pre-wrap">{q.question_text}</p>
                            {(q.question_type === "multiple_choice" || q.question_type === "true_false") &&
                            opts.length > 0 ? (
                                <ul className="mt-4 space-y-2">
                                    {opts.map((o) => (
                                        <li key={o.id}>
                                            <label className="flex cursor-pointer items-start gap-2 text-sm">
                                                <input
                                                    type="radio"
                                                    className="mt-1"
                                                    name={q.id}
                                                    checked={st.selected_option_id === o.id}
                                                    onChange={() => setChoice(q.id, o.id)}
                                                />
                                                <span>{o.label}</span>
                                            </label>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <textarea
                                    className="mt-4 flex min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={st.answer_text ?? ""}
                                    onChange={(e) => setText(q.id, e.target.value)}
                                    placeholder="Your answer"
                                />
                            )}
                        </div>
                    );
                })}

            {attemptId && !done && questions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        className={cn(buttonVariants({ variant: "outline" }))}
                        disabled={saving}
                        onClick={() => void handleSave()}
                    >
                        {saving ? "Saving…" : "Save progress"}
                    </button>
                    <button
                        type="button"
                        className={cn(buttonVariants())}
                        disabled={saving}
                        onClick={() => void handleSubmit()}
                    >
                        Submit exam
                    </button>
                </div>
            )}
        </div>
    );
}
