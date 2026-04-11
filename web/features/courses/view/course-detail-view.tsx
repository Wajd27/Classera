"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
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
import { UserPlus } from "lucide-react";
import { listEnrollmentCandidates } from "../model/courses.repository";
import { useCourseDetailViewModel } from "../view-model/use-course-detail-view-model";
import { CourseMaterialsSection } from "./course-materials-section";

function formatCandidateLabel(c: { full_name: string; email: string }) {
    const name = (c.full_name ?? "").trim() || "Student";
    if (!c.email?.trim()) {
        return name;
    }
    return `${name} (${c.email.trim()})`;
}

function tabFromQuery(raw: string | null): string {
    if (raw === "students" || raw === "sessions" || raw === "materials" || raw === "overview") {
        return raw;
    }
    return "overview";
}

export function CourseDetailView() {
    const searchParams = useSearchParams();
    const urlTab = useMemo(() => tabFromQuery(searchParams.get("tab")), [searchParams]);
    const { data: session } = useSession();
    const { course, sessions, loading, enrollStudent, unenrollStudent, saveEnrollmentGrades } =
        useCourseDetailViewModel();
    const isStudent = session?.user?.user_type === "student";
    const ut = session?.user?.user_type ?? "";
    const canManageEnrollments =
        !isStudent &&
        (ut === "institute_manager" || ut === "super_admin" || ut === "teacher");

    const [addOpen, setAddOpen] = useState(false);
    const [candidates, setCandidates] = useState<{ id: string; full_name: string; email: string }[]>(
        []
    );
    const [loadingCandidates, setLoadingCandidates] = useState(false);
    const [selectedStudentId, setSelectedStudentId] = useState<string>("");
    const [enrolling, setEnrolling] = useState(false);
    const [removingId, setRemovingId] = useState<string | null>(null);
    const [gradeEdits, setGradeEdits] = useState<
        Record<string, { current: string; final: string; letter: string }>
    >({});
    const [savingGradeId, setSavingGradeId] = useState<string | null>(null);

    useEffect(() => {
        if (!course?.course_enrollments) {
            return;
        }
        const next: Record<string, { current: string; final: string; letter: string }> = {};
        for (const e of course.course_enrollments) {
            next[e.id] = {
                current:
                    e.current_grade !== undefined && e.current_grade !== null
                        ? String(e.current_grade)
                        : "",
                final:
                    e.final_grade !== undefined && e.final_grade !== null ? String(e.final_grade) : "",
                letter: e.letter_grade ?? "",
            };
        }
        setGradeEdits(next);
    }, [course]);

    useEffect(() => {
        if (!addOpen || !course?.id) {
            return;
        }
        let cancelled = false;
        (async () => {
            setLoadingCandidates(true);
            setSelectedStudentId("");
            try {
                const rows = await listEnrollmentCandidates(course.id);
                if (!cancelled) {
                    setCandidates(rows);
                    if (rows.length > 0) {
                        setSelectedStudentId(rows[0]!.id);
                    }
                }
            } finally {
                if (!cancelled) setLoadingCandidates(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [addOpen, course?.id]);

    async function handleEnroll() {
        if (!course || !selectedStudentId) {
            toast.error("Select a student");
            return;
        }
        setEnrolling(true);
        try {
            const result = await enrollStudent(selectedStudentId);
            if (result.ok) {
                toast.success("Student added to this course");
                setAddOpen(false);
            } else {
                toast.error(result.message);
            }
        } finally {
            setEnrolling(false);
        }
    }

    function parseOptionalNumber(raw: string): number | null | undefined {
        const t = raw.trim();
        if (t === "") {
            return null;
        }
        const n = Number(t);
        if (Number.isNaN(n)) {
            return undefined;
        }
        return n;
    }

    async function handleSaveGrades(enrollmentId: string) {
        const g = gradeEdits[enrollmentId];
        if (!g) {
            return;
        }
        const current = parseOptionalNumber(g.current);
        const final = parseOptionalNumber(g.final);
        if (current === undefined || final === undefined) {
            toast.error("Enter valid numbers or leave fields empty");
            return;
        }
        const letter = g.letter.trim();
        setSavingGradeId(enrollmentId);
        try {
            const result = await saveEnrollmentGrades(enrollmentId, {
                current_grade: current,
                final_grade: final,
                letter_grade: letter === "" ? null : letter,
            });
            if (result.ok) {
                toast.success("Grades saved");
            } else {
                toast.error(result.message);
            }
        } finally {
            setSavingGradeId(null);
        }
    }

    async function handleRemove(enrollmentId: string, name: string) {
        if (!confirm(`Remove ${name} from this course? They will lose access until re-enrolled.`)) {
            return;
        }
        setRemovingId(enrollmentId);
        try {
            const result = await unenrollStudent(enrollmentId);
            if (result.ok) {
                toast.success("Student removed from course");
            } else {
                toast.error(result.message);
            }
        } finally {
            setRemovingId(null);
        }
    }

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

    const colCount = canManageEnrollments ? 8 : 3;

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

            <Tabs key={`${course.id}-${urlTab}`} defaultValue={urlTab}>
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    {!isStudent && <TabsTrigger value="students">Students</TabsTrigger>}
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
                    {!isStudent && (
                        <div className="rounded-lg border border-border bg-muted/30 p-4">
                            <h3 className="text-sm font-semibold">Teaching &amp; assessment</h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Session schedules appear under the Sessions tab. For timed exams linked to this
                                course, use Exams (assignments and grading flows can extend the same APIs later).
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                                <Link
                                    href={`/dashboard/exams?course_id=${course.id}`}
                                    className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
                                >
                                    Exams for this course
                                </Link>
                                <Link
                                    href={`/dashboard/exams/new?course_id=${course.id}`}
                                    className={cn(buttonVariants({ size: "sm" }))}
                                >
                                    New exam
                                </Link>
                            </div>
                        </div>
                    )}
                </TabsContent>
                {!isStudent && (
                    <TabsContent value="students" className="mt-4 space-y-4">
                        {canManageEnrollments && (
                            <div className="flex flex-wrap items-center justify-end gap-2">
                                <Button type="button" size="sm" className="gap-1.5" onClick={() => setAddOpen(true)}>
                                    <UserPlus className="size-4" />
                                    Add student
                                </Button>
                            </div>
                        )}
                        <div className="rounded-xl border border-border bg-card">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Student</TableHead>
                                        <TableHead>Email</TableHead>
                                        <TableHead>Status</TableHead>
                                        {canManageEnrollments && (
                                            <>
                                                <TableHead className="w-24">Current</TableHead>
                                                <TableHead className="w-24">Final</TableHead>
                                                <TableHead className="w-20">Letter</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </>
                                        )}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(course.course_enrollments ?? []).length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={colCount}
                                                className="text-center text-muted-foreground"
                                            >
                                                No enrollments yet
                                                {canManageEnrollments && " — use Add student to enroll someone."}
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
                                                {canManageEnrollments && (
                                                    <>
                                                        <TableCell>
                                                            <input
                                                                className="h-8 w-full min-w-[4rem] rounded-md border border-input bg-background px-2 text-sm"
                                                                value={gradeEdits[e.id]?.current ?? ""}
                                                                onChange={(ev) =>
                                                                    setGradeEdits((prev) => ({
                                                                        ...prev,
                                                                        [e.id]: {
                                                                            ...(prev[e.id] ?? {
                                                                                current: "",
                                                                                final: "",
                                                                                letter: "",
                                                                            }),
                                                                            current: ev.target.value,
                                                                        },
                                                                    }))
                                                                }
                                                                inputMode="decimal"
                                                            />
                                                        </TableCell>
                                                        <TableCell>
                                                            <input
                                                                className="h-8 w-full min-w-[4rem] rounded-md border border-input bg-background px-2 text-sm"
                                                                value={gradeEdits[e.id]?.final ?? ""}
                                                                onChange={(ev) =>
                                                                    setGradeEdits((prev) => ({
                                                                        ...prev,
                                                                        [e.id]: {
                                                                            ...(prev[e.id] ?? {
                                                                                current: "",
                                                                                final: "",
                                                                                letter: "",
                                                                            }),
                                                                            final: ev.target.value,
                                                                        },
                                                                    }))
                                                                }
                                                                inputMode="decimal"
                                                            />
                                                        </TableCell>
                                                        <TableCell>
                                                            <input
                                                                className="h-8 w-14 rounded-md border border-input bg-background px-2 text-sm"
                                                                value={gradeEdits[e.id]?.letter ?? ""}
                                                                onChange={(ev) =>
                                                                    setGradeEdits((prev) => ({
                                                                        ...prev,
                                                                        [e.id]: {
                                                                            ...(prev[e.id] ?? {
                                                                                current: "",
                                                                                final: "",
                                                                                letter: "",
                                                                            }),
                                                                            letter: ev.target.value,
                                                                        },
                                                                    }))
                                                                }
                                                                maxLength={4}
                                                            />
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <div className="flex flex-wrap justify-end gap-1.5">
                                                                <Button
                                                                    type="button"
                                                                    variant="secondary"
                                                                    size="xs"
                                                                    disabled={savingGradeId === e.id}
                                                                    onClick={() => void handleSaveGrades(e.id)}
                                                                >
                                                                    {savingGradeId === e.id
                                                                        ? "Saving…"
                                                                        : "Save grades"}
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    variant="destructive"
                                                                    size="xs"
                                                                    disabled={removingId === e.id}
                                                                    onClick={() =>
                                                                        handleRemove(
                                                                            e.id,
                                                                            e.students
                                                                                ?.users_students_user_idTousers
                                                                                ?.full_name ?? "this student"
                                                                        )
                                                                    }
                                                                >
                                                                    {removingId === e.id ? "Removing…" : "Remove"}
                                                                </Button>
                                                            </div>
                                                        </TableCell>
                                                    </>
                                                )}
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </TabsContent>
                )}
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
                <TabsContent value="materials" className="mt-4">
                    <CourseMaterialsSection
                        courseId={course.id}
                        canManage={canManageEnrollments}
                    />
                </TabsContent>
            </Tabs>

            <Dialog open={addOpen} onOpenChange={setAddOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add student to course</DialogTitle>
                        <DialogDescription>
                            Choose an active student from this institute who is not already enrolled in an active
                            state.
                        </DialogDescription>
                    </DialogHeader>
                    {loadingCandidates ? (
                        <p className="text-sm text-muted-foreground">Loading students…</p>
                    ) : candidates.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            No students available. Add student users in{" "}
                            <Link href="/dashboard/users/new" className="underline underline-offset-2">
                                Users
                            </Link>{" "}
                            first, or everyone who can join is already enrolled.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            <Label htmlFor="enroll-student">Student</Label>
                            <select
                                id="enroll-student"
                                className={cn(
                                    "h-9 w-full rounded-lg border border-input bg-background px-2.5 py-1 text-sm outline-none transition-colors",
                                    "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                                    "disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30"
                                )}
                                value={selectedStudentId}
                                onChange={(e) => setSelectedStudentId(e.target.value)}
                            >
                                {candidates.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {formatCandidateLabel(c)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                    <DialogFooter className="border-0 bg-transparent p-0 pt-2 sm:justify-end">
                        <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            disabled={
                                enrolling || loadingCandidates || candidates.length === 0 || !selectedStudentId
                            }
                            onClick={() => void handleEnroll()}
                        >
                            {enrolling ? "Adding…" : "Add to course"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
